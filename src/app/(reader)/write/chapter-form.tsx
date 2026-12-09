"use client";

import Link from "next/link";
import { useActionState, useRef, useState, useSyncExternalStore } from "react";
import { ChapterArticle } from "@/components/reading/chapter-view";
import type { FormState } from "@/controllers/auth";
import { deleteChapterAction, grabChapterAction } from "@/controllers/write";
import { Dropdown } from "@/components/dropdown";

type Step = { id: number; number: number } | undefined;

const subscribe = () => () => {};

// Formatted in the browser so the time is the author's own, not the server's.
function SavedAt({ at }: { at: number }) {
  const label = useSyncExternalStore(
    subscribe,
    () => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
    () => "",
  );
  return label ? <span>Last saved {label}</span> : null;
}

export function ChapterForm({
  action,
  novelId,
  chapterId,
  heading,
  number,
  nextNumber,
  title,
  body,
  titleMy,
  bodyMy,
  hidden,
  updatedAt,
  previous,
  next,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  novelId: number;
  chapterId?: number;
  heading: string;
  number?: number;
  nextNumber?: number;
  title: string;
  body: string;
  titleMy: string;
  bodyMy: string;
  hidden: boolean;
  updatedAt?: number;
  previous?: Step;
  next?: Step;
}) {
  const [state, formAction, saving] = useActionState(action, null as FormState);
  const [numberValue, setNumberValue] = useState(number === undefined ? "" : String(number));
  const [titleValue, setTitleValue] = useState(title);
  const [bodyValue, setBodyValue] = useState(body);
  const [titleMyValue, setTitleMyValue] = useState(titleMy);
  const [bodyMyValue, setBodyMyValue] = useState(bodyMy);
  const [hiddenValue, setHiddenValue] = useState(hidden);
  const [language, setLanguage] = useState<"my" | "en">(!bodyMy.trim() && body.trim() ? "en" : "my");
  const [url, setUrl] = useState("");
  const [grabbing, setGrabbing] = useState(false);
  const [grabError, setGrabError] = useState("");
  const [grabNotice, setGrabNotice] = useState("");
  const englishArea = useRef<HTMLTextAreaElement>(null);
  const burmeseArea = useRef<HTMLTextAreaElement>(null);
  const preview = useRef<HTMLDialogElement>(null);
  const unpublish = useRef<HTMLDialogElement>(null);
  const remove = useRef<HTMLDialogElement>(null);
  const published = chapterId !== undefined && !hidden;
  const burmese = language === "my";
  const text = burmese ? bodyMyValue : bodyValue;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  async function grab() {
    setGrabbing(true);
    setGrabError("");
    setGrabNotice("");
    try {
      const result = await grabChapterAction(novelId, url);
      console.log("[grab]", result);
      if (!result.ok) {
        setGrabError(result.error);
        return;
      }
      setTitleValue((current) => (current.trim() === "" ? result.title : current));
      setBodyValue((current) => (current.trim() === "" ? result.body : current));
      setGrabNotice(result.notices.join(" "));
      setLanguage("en");
    } finally {
      setGrabbing(false);
    }
  }

  // execCommand is the only way to edit a textarea and keep the browser's undo history.
  function edit(command: "undo" | "redo" | "quote" | "break") {
    const area = (burmese ? burmeseArea : englishArea).current;
    if (!area) return;
    area.focus();
    if (command === "undo" || command === "redo") {
      document.execCommand(command);
      return;
    }
    const selected = area.value.slice(area.selectionStart, area.selectionEnd);
    document.execCommand("insertText", false, command === "quote" ? `“${selected}”` : "\n\n***\n\n");
  }

  return (
    <>
      <form className="chapter-edit-form" id="chapter-form" action={formAction}>
        {/* Pressing Enter in a field uses the first submit button, which must follow the status radio. */}
        <button className="sr" type="submit" tabIndex={-1} aria-hidden="true">
          Save
        </button>
        <input type="hidden" name="novelId" value={novelId} />
        {chapterId !== undefined ? <input type="hidden" name="chapterId" value={chapterId} /> : null}
        <div className="studio-head row-head">
          <div>
            <h1>{heading}</h1>
            <p className="chapter-saved">
              <span className={published ? "pill pill-ok" : "pill"}>{published ? "Published" : "Draft"}</span>
              {updatedAt !== undefined ? <SavedAt at={updatedAt} /> : null}
            </p>
          </div>
          <div className="chapter-buttons">
            <button className="btn2 preview-button" type="button" onClick={() => preview.current?.showModal()}>
              Preview
            </button>
            <div className="chapter-save">
              {published ? (
                <button className="btn2" type="button" disabled={saving} onClick={() => unpublish.current?.showModal()}>
                  Save draft
                </button>
              ) : (
                <button className="btn2" type="submit" name="intent" value="draft" disabled={saving}>
                  Save draft
                </button>
              )}
              <button className="btn" type="submit" name="intent" value="publish" disabled={saving}>
                {published ? "Publish changes" : "Publish"}
              </button>
            </div>
          </div>
        </div>
        {state?.error ? (
          <p className="notice" role="alert">
            {state.error}
          </p>
        ) : null}
        <div className="with-side">
          <section className="panel with-side-main" aria-label="Chapter content">
            <div className="field">
              <label htmlFor="chapter-source-url">Source page</label>
              <div className="grab-row">
                <input
                  id="chapter-source-url"
                  type="text"
                  inputMode="url"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    if (!grabbing) void grab();
                  }}
                  placeholder="https://"
                />
                <button className="btn2" type="button" onClick={grab} disabled={grabbing}>
                  Grab
                </button>
              </div>
              {grabError ? <p className="error">{grabError}</p> : null}
              {grabNotice ? <span className="hint">{grabNotice}</span> : null}
            </div>
            <div className="number-title">
              <div className="field">
                <label htmlFor="chapter-number">Number</label>
                <input
                  id="chapter-number"
                  name="number"
                  type="number"
                  min={1}
                  value={numberValue}
                  onChange={(event) => setNumberValue(event.target.value)}
                  placeholder={nextNumber === undefined ? undefined : String(nextNumber)}
                />
              </div>
              {/* Both languages stay in the form; only the chosen one is on screen. */}
              <div className="field" hidden={burmese}>
                <label htmlFor="chapter-title">Chapter title</label>
                <input
                  id="chapter-title"
                  name="title"
                  value={titleValue}
                  onChange={(event) => setTitleValue(event.target.value)}
                  placeholder="Enter a chapter title"
                />
              </div>
              <div className="field" hidden={!burmese}>
                <label htmlFor="chapter-title-my">Burmese title</label>
                <input
                  id="chapter-title-my"
                  name="titleMy"
                  lang="my"
                  value={titleMyValue}
                  onChange={(event) => setTitleMyValue(event.target.value)}
                  placeholder="The title readers see"
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor={burmese ? "chapter-body-my" : "chapter-body"}>
                {burmese ? "Burmese chapter text" : "Chapter text"}
              </label>
              <div className="toolbar" role="group" aria-label="Formatting">
                <button type="button" aria-label="Quote" onClick={() => edit("quote")}>
                  “ ”
                </button>
                <button type="button" aria-label="Scene break" onClick={() => edit("break")}>
                  ***
                </button>
                <span aria-hidden="true" />
                <button type="button" aria-label="Undo" onClick={() => edit("undo")}>
                  ↶
                </button>
                <button type="button" aria-label="Redo" onClick={() => edit("redo")}>
                  ↷
                </button>
              </div>
              <textarea
                ref={englishArea}
                id="chapter-body"
                className="chapter-text"
                name="body"
                hidden={burmese}
                value={bodyValue}
                onChange={(event) => setBodyValue(event.target.value)}
                placeholder="The English chapter, for your own notes"
              />
              <textarea
                ref={burmeseArea}
                id="chapter-body-my"
                className="chapter-text"
                name="bodyMy"
                lang="my"
                hidden={!burmese}
                value={bodyMyValue}
                onChange={(event) => setBodyMyValue(event.target.value)}
                placeholder="The chapter readers see"
              />
              <span className="hint">
                {words.toLocaleString("en-US")} words · {text.length.toLocaleString("en-US")} characters
              </span>
            </div>
            {previous || next ? (
              <nav className="chapter-steps" aria-label="Other chapters">
                {previous ? (
                  <Link className="btn2" href={`/write/${novelId}/chapters/${previous.id}`}>
                    ← Chapter {previous.number}
                  </Link>
                ) : (
                  <span />
                )}
                {next ? (
                  <Link className="btn2" href={`/write/${novelId}/chapters/${next.id}`}>
                    Chapter {next.number} →
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            ) : null}
          </section>
          <aside className="with-side-aside">
            <div className="panel">
              <h2>Publishing</h2>
              <fieldset className="field">
                <legend>Status</legend>
                <div className="status-choices">
                  <label>
                    <input type="radio" name="hidden" value="true" checked={hiddenValue} onChange={() => setHiddenValue(true)} />
                    Draft
                  </label>
                  <label>
                    <input type="radio" name="hidden" value="false" checked={!hiddenValue} onChange={() => setHiddenValue(false)} />
                    Published
                  </label>
                </div>
              </fieldset>
            </div>
            <div className="panel">
              <h2>Chapter language</h2>
              <div className="field">
                <label className="sr" htmlFor="chapter-language">
                  Chapter language
                </label>
                {/* No name, so it is not part of the form: it only picks which text is shown. */}
                <Dropdown
                  id="chapter-language"
                  value={language}
                  onChange={(next) => setLanguage(next === "en" ? "en" : "my")}
                  options={[
                    { value: "en", label: "English" },
                    { value: "my", label: "Burmese" },
                  ]}
                />
                <span className="hint">Readers see the Burmese text when there is some, and can switch to English. With only English, they read that.</span>
              </div>
            </div>
            {chapterId !== undefined ? (
              <button className="btn2 danger" type="button" onClick={() => remove.current?.showModal()}>
                Delete chapter
              </button>
            ) : null}
          </aside>
        </div>
      </form>

      <dialog ref={preview} className="confirm chapter-preview" aria-label="Chapter preview">
        <ChapterArticle
          title={(burmese ? titleMyValue : titleValue) || "Untitled chapter"}
          body={text}
          language={burmese ? "my" : "en"}
        />
        <div className="confirm-actions">
          <button className="btn2" type="button" onClick={() => preview.current?.close()}>
            Close preview
          </button>
        </div>
      </dialog>

      {published ? (
        <dialog ref={unpublish} className="confirm" aria-labelledby="unpublish-title">
          <h2 id="unpublish-title">Move to draft?</h2>
          <p>Your changes are saved and readers will no longer see this chapter.</p>
          <div className="confirm-actions">
            <button className="btn2" type="button" onClick={() => unpublish.current?.close()}>
              Cancel
            </button>
            <button
              className="btn"
              type="submit"
              form="chapter-form"
              name="intent"
              value="draft"
              onClick={() => unpublish.current?.close()}
            >
              Move to draft
            </button>
          </div>
        </dialog>
      ) : null}

      {chapterId !== undefined ? (
        <dialog ref={remove} className="confirm" aria-labelledby="delete-title">
          <h2 id="delete-title">Delete chapter {number}?</h2>
          <p>This cannot be undone.</p>
          <div className="confirm-actions">
            <button className="btn2" type="button" onClick={() => remove.current?.close()}>
              Cancel
            </button>
            <form action={deleteChapterAction}>
              <input type="hidden" name="novelId" value={novelId} />
              <input type="hidden" name="chapterId" value={chapterId} />
              <button className="btn2 destroy" type="submit">
                Delete
              </button>
            </form>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
