"use client";

import { useRef } from "react";
import { moderateReviewAction } from "@/controllers/admin/reviews";

export function DeleteReview({
  reviewId,
  readerName,
  filters,
}: {
  reviewId: number;
  readerName: string;
  filters: Record<string, string>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = `delete-review-${reviewId}`;
  return (
    <>
      <button className="btn2 danger" type="button" onClick={() => dialog.current?.showModal()}>
        Delete
      </button>
      <dialog ref={dialog} className="confirm" aria-labelledby={title}>
        <h2 id={title}>Delete this review?</h2>
        <p>The review by {readerName} is removed for good. This cannot be undone.</p>
        <div className="confirm-actions">
          <button className="btn2" type="button" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <form action={moderateReviewAction}>
            <input type="hidden" name="reviewId" value={reviewId} />
            <input type="hidden" name="decision" value="delete" />
            {Object.entries(filters).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <button className="btn2 destroy" type="submit">
              Delete
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}
