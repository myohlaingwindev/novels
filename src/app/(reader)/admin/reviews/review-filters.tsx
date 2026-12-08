"use client";

import { Dropdown } from "@/components/dropdown";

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
        <Dropdown
          id="review-rating"
          name="rating"
          defaultValue={rating}
          submitOnChange
          options={[
            { value: "", label: "Any rating" },
            { value: "1", label: "1 star" },
            { value: "2", label: "2 stars" },
            { value: "3", label: "3 stars" },
            { value: "4", label: "4 stars" },
            { value: "5", label: "5 stars" },
          ]}
        />
      </div>
      <button className="sr" type="submit">
        Search
      </button>
    </form>
  );
}
