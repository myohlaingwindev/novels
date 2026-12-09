"use client";

import { useActionState, useState } from "react";
import { searchReplaceAction } from "@/controllers/write";
import type { SearchReplaceState } from "@/types/chapter";

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

export function SearchReplace({ novelId }: { novelId: number }) {
  const [state, formAction, busy] = useActionState(searchReplaceAction, null as SearchReplaceState);
  // Controlled, so the words stay in the boxes after the form is sent.
  const [find, setFind] = useState("");
  const [replacement, setReplacement] = useState("");
  // Replace is offered only for the words that were just searched.
  const preview = state && "samples" in state && state.find === find ? state : null;

  return (
    <details className="panel search-replace">
      <summary>Search and replace</summary>
      <form action={formAction}>
        <input type="hidden" name="novelId" value={novelId} />
        <div className="split">
          <div className="field">
            <label htmlFor="replace-find">Find in Burmese text</label>
            <input
              id="replace-find"
              name="find"
              required
              maxLength={200}
              value={find}
              onChange={(event) => setFind(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="replace-with">Replace with</label>
            <input
              id="replace-with"
              name="replacement"
              maxLength={200}
              value={replacement}
              onChange={(event) => setReplacement(event.target.value)}
            />
          </div>
        </div>
        <div className="search-replace-actions">
          <button className="btn2" type="submit" name="intent" value="find" disabled={busy}>
            Search
          </button>
          {preview && preview.matches > 0 ? (
            <button className="btn2 destroy" type="submit" name="intent" value="replace" disabled={busy}>
              Replace all {preview.matches}
            </button>
          ) : null}
        </div>
      </form>
      <div aria-live="polite">
        {state && "error" in state ? (
          <p className="error" role="alert">
            {state.error}
          </p>
        ) : null}
        {state && "done" in state ? <p className="notice">{state.done}</p> : null}
        {preview ? (
          preview.matches === 0 ? (
            <p>No chapter has that text.</p>
          ) : (
            <>
              <p>
                {plural(preview.matches, "match", "matches")} in {plural(preview.chapters, "chapter")}, drafts and published.{" "}
                {replacement ? "" : "The replacement is empty, so the text will be removed. "}This cannot be undone.
              </p>
              <ul>
                {preview.samples.map((sample) => (
                  <li key={sample.number}>
                    <b>Chapter {sample.number}</b> …{sample.text}…
                  </li>
                ))}
              </ul>
              {preview.chapters > preview.samples.length ? (
                <p>And {plural(preview.chapters - preview.samples.length, "more chapter")}.</p>
              ) : null}
            </>
          )
        ) : null}
      </div>
    </details>
  );
}
