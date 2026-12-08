"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import type { FormState } from "@/controllers/auth";
import { deleteReviewAction, saveReviewAction } from "@/controllers/reviews";

const maxLength = 2000;

type Novel = { id: number; slug: string; title: string; author: string; color: string };
type Mine = { rating: number; body: string; posted: string; hidden: boolean };

export function ReviewBox({
  novel,
  canReview,
  continueNumber,
  startNumber,
  mine,
}: {
  novel: Novel;
  canReview: boolean;
  continueNumber: number | null;
  startNumber: number | null;
  mine: Mine | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const remove = useRef<HTMLDialogElement>(null);
  // Each opening gets a fresh form, so a cancelled edit is not kept.
  const [opened, setOpened] = useState(0);

  function write() {
    setOpened((count) => count + 1);
    dialog.current?.showModal();
  }

  return (
    <>
      <section className="review-box">
        {mine ? (
          <>
            <h3>Your review</h3>
            <div className="review-box-row">
              <span className="review-stars" role="img" aria-label={`Your rating: ${mine.rating} out of 5`}>
                {"★".repeat(mine.rating)}
                {"☆".repeat(5 - mine.rating)}
              </span>
              <span className="card-meta">Posted {mine.posted}</span>
            </div>
            {mine.body ? <p className="review-box-body">{mine.body}</p> : null}
            {mine.hidden ? <p>Your review is hidden by a moderator.</p> : null}
            <div className="review-actions">
              <button className="btn2" type="button" onClick={write}>
                Edit
              </button>
              {mine.hidden ? null : (
                <button className="btn2 danger" type="button" onClick={() => remove.current?.showModal()}>
                  Delete
                </button>
              )}
            </div>
          </>
        ) : canReview ? (
          <>
            <h3>Share your thoughts</h3>
            <p>
              {continueNumber === null ? "" : `You are on chapter ${continueNumber}. `}Tell other readers what you think.
            </p>
            <button className="btn" type="button" onClick={write}>
              Write a review
            </button>
          </>
        ) : (
          <>
            <h3>Keep reading to review</h3>
            <p>Open a chapter of this novel to leave a review.</p>
            {startNumber === null ? null : (
              <Link className="btn" href={`/novels/${novel.slug}/chapters/${startNumber}`}>
                Start reading
              </Link>
            )}
          </>
        )}
      </section>

      <dialog ref={dialog} className="confirm review-dialog" aria-labelledby="review-title">
        {opened > 0 ? (
          <ReviewForm key={opened} novel={novel} mine={mine} close={() => dialog.current?.close()} />
        ) : null}
      </dialog>

      {mine && !mine.hidden ? (
        <dialog ref={remove} className="confirm" aria-labelledby="remove-review-title">
          <h2 id="remove-review-title">Delete your review?</h2>
          <p>This cannot be undone.</p>
          <div className="confirm-actions">
            <button className="btn2" type="button" onClick={() => remove.current?.close()}>
              Cancel
            </button>
            <form action={deleteReviewAction}>
              <input type="hidden" name="novelId" value={novel.id} />
              <input type="hidden" name="slug" value={novel.slug} />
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

function ReviewForm({ novel, mine, close }: { novel: Novel; mine: Mine | null; close: () => void }) {
  const [state, formAction, saving] = useActionState(saveReviewAction, null as FormState);
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [body, setBody] = useState(mine?.body ?? "");
  const sent = useRef(false);

  // A saved review redirects back without an error; close the dialog then.
  useEffect(() => {
    if (saving) {
      sent.current = true;
    } else if (sent.current) {
      sent.current = false;
      if (!state?.error) close();
    }
  }, [saving, state, close]);

  return (
    <form action={formAction}>
      <input type="hidden" name="novelId" value={novel.id} />
      <div className="review-dialog-head">
        <h2 id="review-title">{mine ? "Edit your review" : "Write a review"}</h2>
        <button className="close" type="button" aria-label="Close" onClick={close}>
          ✕
        </button>
      </div>
      <div className="review-novel">
        <span style={{ background: novel.color }} aria-hidden="true" />
        <div>
          <strong>{novel.title}</strong>
          <small>by {novel.author}</small>
        </div>
      </div>
      <fieldset className="field">
        <legend>Your rating</legend>
        <div className="star-input">
          {[1, 2, 3, 4, 5].map((stars) => (
            <label key={stars} className={stars <= rating ? "on" : undefined}>
              <input
                className="sr"
                type="radio"
                name="rating"
                value={stars}
                required
                checked={rating === stars}
                onChange={() => setRating(stars)}
              />
              <span aria-hidden="true">★</span>
              <span className="sr">
                {stars} {stars === 1 ? "star" : "stars"}
              </span>
            </label>
          ))}
        </div>
        <span className="card-meta">Tap a star. 1 is poor, 5 is excellent.</span>
      </fieldset>
      <div className="field">
        <label htmlFor="review-body">Your review</label>
        <textarea
          id="review-body"
          name="body"
          rows={6}
          maxLength={maxLength}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="What did you like or dislike? Tell other readers about the story, characters and writing."
        />
        <span className="card-meta review-count">
          {body.length} / {maxLength}
        </span>
      </div>
      <p className="review-rules">
        Be kind and honest. Reviews with offensive language or spoilers may be hidden. You can edit your review at any
        time.
      </p>
      {state?.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
      <div className="confirm-actions">
        <button className="btn2" type="button" onClick={close}>
          Cancel
        </button>
        <button className="btn" type="submit" disabled={saving}>
          {mine ? "Save changes" : "Post review"}
        </button>
      </div>
    </form>
  );
}
