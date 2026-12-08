"use client";

export function ReviewFilters({ tab, q, rating }: { tab: string; q: string; rating: string }) {
  return (
    <form className="admin-filters moderation-filters" method="get">
      <input type="hidden" name="tab" value={tab} />
      <label className="sr" htmlFor="review-search">
        Search reviews
      </label>
      <div className="grow">
        <input id="review-search" name="q" type="search" defaultValue={q} placeholder="Search by novel or reader" />
      </div>
      <div className="field">
        <label htmlFor="review-rating">Rating</label>
        <select id="review-rating" name="rating" defaultValue={rating} onChange={(event) => event.target.form?.requestSubmit()}>
          <option value="">Any rating</option>
          <option value="1">1 star</option>
          <option value="2">2 stars</option>
          <option value="3">3 stars</option>
          <option value="4">4 stars</option>
          <option value="5">5 stars</option>
        </select>
      </div>
      <button className="sr" type="submit">
        Search
      </button>
    </form>
  );
}
