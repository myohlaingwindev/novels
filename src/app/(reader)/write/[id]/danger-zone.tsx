"use client";

import { useRef, useState } from "react";
import { deleteNovelAction, dropNovelAction } from "@/controllers/write";

export function DangerZone({ novelId, title, hidden }: { novelId: number; title: string; hidden: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");

  function open() {
    setTyped("");
    dialog.current?.showModal();
  }

  return (
    <section className="panel" aria-labelledby="danger">
      <h2 id="danger">{hidden ? "Delete novel" : "Drop novel"}</h2>
      <p className="hint">
        {hidden
          ? "This novel is a draft. Deleting it removes its chapters, glossary and reviews for good."
          : "Dropping takes the novel out of the library and turns it back into a draft. Nothing is deleted. You can delete a draft afterwards."}
      </p>
      <div>
        <button className="btn2 danger" type="button" onClick={open}>
          {hidden ? "Delete novel" : "Drop novel"}
        </button>
      </div>
      <dialog ref={dialog} className="confirm" aria-labelledby="danger-title">
        {hidden ? (
          <form action={deleteNovelAction}>
            <input type="hidden" name="id" value={novelId} />
            <h2 id="danger-title">Delete this novel?</h2>
            <p>
              “{title}” and all its chapters will be removed. This cannot be undone. Type the title to confirm.
            </p>
            <div className="field">
              <label htmlFor="danger-title-input">Novel title</label>
              <input
                id="danger-title-input"
                name="title"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="confirm-actions" style={{ marginTop: 24 }}>
              <button className="btn2" type="button" onClick={() => dialog.current?.close()}>
                Cancel
              </button>
              <button className="btn2 destroy" type="submit" disabled={typed.trim() !== title.trim()}>
                Delete forever
              </button>
            </div>
          </form>
        ) : (
          <form action={dropNovelAction}>
            <input type="hidden" name="id" value={novelId} />
            <h2 id="danger-title">Drop this novel?</h2>
            <p>“{title}” will leave the library and become a draft. Readers will no longer see it.</p>
            <div className="confirm-actions">
              <button className="btn2" type="button" onClick={() => dialog.current?.close()}>
                Cancel
              </button>
              <button className="btn2 destroy" type="submit">
                Drop novel
              </button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  );
}
