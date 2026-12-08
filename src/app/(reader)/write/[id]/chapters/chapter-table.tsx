"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { bulkChaptersAction, deleteChapterAction, moveChapterAction } from "@/controllers/write";

export type ChapterRow = {
  id: number;
  number: number;
  title: string;
  hidden: boolean;
  words: number;
  updated: string;
  first: boolean;
  last: boolean;
};

// "all" is the bulk delete; a number is the row whose Delete button was pressed.
type Pending = "all" | ChapterRow | null;

export function ChapterTable({
  novelId,
  view,
  rows,
  empty,
}: {
  novelId: number;
  view: string;
  rows: ChapterRow[];
  empty: string;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [pending, setPending] = useState<Pending>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const none = selected.length === 0;

  function ask(target: Pending) {
    setPending(target);
    dialog.current?.showModal();
  }

  function toggle(id: number, on: boolean) {
    setSelected((ids) => (on ? [...ids, id] : ids.filter((other) => other !== id)));
  }

  const hidden = (
    <>
      <input type="hidden" name="novelId" value={novelId} />
      <input type="hidden" name="view" value={view} />
    </>
  );

  return (
    <>
      <form id="bulk-chapters" className="bulk-bar" action={bulkChaptersAction}>
        {hidden}
        <span aria-live="polite">{selected.length} selected</span>
        <button className="btn2" type="submit" name="intent" value="publish" disabled={none}>
          Publish
        </button>
        <button className="btn2" type="submit" name="intent" value="draft" disabled={none}>
          Move to draft
        </button>
        <button className="btn2 danger" type="button" disabled={none} onClick={() => ask("all")}>
          Delete
        </button>
      </form>
      <div className="user-table chapter-table">
        <div className="user-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr">Select</span>
                </th>
                <th scope="col">Order</th>
                <th scope="col">#</th>
                <th scope="col">Title</th>
                <th scope="col">Status</th>
                <th scope="col">Words</th>
                <th scope="col">Updated</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr className="empty-row">
                  <td colSpan={8}>{empty}</td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="cell-select">
                      <input
                        type="checkbox"
                        name="chapterId"
                        value={row.id}
                        form="bulk-chapters"
                        aria-label={`Select chapter ${row.number}`}
                        checked={selected.includes(row.id)}
                        onChange={(event) => toggle(row.id, event.target.checked)}
                      />
                    </td>
                    <td className="cell-order">
                      <form action={moveChapterAction}>
                        {hidden}
                        <input type="hidden" name="chapterId" value={row.id} />
                        <button
                          className="nudge"
                          type="submit"
                          name="direction"
                          value="up"
                          disabled={row.first}
                          aria-label={`Move chapter ${row.number} up`}
                        >
                          ▲
                        </button>
                        <button
                          className="nudge"
                          type="submit"
                          name="direction"
                          value="down"
                          disabled={row.last}
                          aria-label={`Move chapter ${row.number} down`}
                        >
                          ▼
                        </button>
                      </form>
                    </td>
                    <td className="cell-number">
                      <b>{row.number}</b>
                    </td>
                    <td className="cell-title">
                      <span className="card-number">{row.number} · </span>
                      {row.title}
                    </td>
                    <td className="cell-status">
                      <span className={row.hidden ? "pill" : "pill pill-ok"}>{row.hidden ? "Draft" : "Published"}</span>
                    </td>
                    <td className="cell-words">{row.words.toLocaleString("en-US")}</td>
                    <td className="cell-updated">{row.updated}</td>
                    <td className="cell-actions">
                      <div className="row-actions">
                        <Link
                          className="btn2"
                          href={`/write/${novelId}/chapters/${row.id}`}
                          aria-label={`Edit chapter ${row.number}`}
                        >
                          Edit
                        </Link>
                        <button
                          className="btn2 danger"
                          type="button"
                          aria-label={`Delete chapter ${row.number}`}
                          onClick={() => ask(row)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <dialog ref={dialog} className="confirm" aria-labelledby="confirm-title" onClose={() => setPending(null)}>
        <h2 id="confirm-title">
          {pending && pending !== "all"
            ? `Delete chapter ${pending.number}?`
            : `Delete ${selected.length} ${selected.length === 1 ? "chapter" : "chapters"}?`}
        </h2>
        <p>
          {pending && pending !== "all" ? `“${pending.title}” will be removed. ` : ""}This cannot be undone.
        </p>
        <div className="confirm-actions">
          <button className="btn2" type="button" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          {pending && pending !== "all" ? (
            <form action={deleteChapterAction}>
              <input type="hidden" name="novelId" value={novelId} />
              <input type="hidden" name="chapterId" value={pending.id} />
              <button className="btn2 destroy" type="submit">
                Delete
              </button>
            </form>
          ) : (
            <button className="btn2 destroy" type="submit" form="bulk-chapters" name="intent" value="delete">
              Delete
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
