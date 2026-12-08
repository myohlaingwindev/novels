"use client";

import { Dropdown } from "@/components/dropdown";

export function GenreSort({ sort }: { sort: string }) {
  return (
    <form className="sort-form" method="get">
      <label htmlFor="sort">Sort by</label>
      <Dropdown
        id="sort"
        name="sort"
        defaultValue={sort}
        submitOnChange
        options={[
          { value: "popular", label: "Popular" },
          { value: "newest", label: "Newest" },
          { value: "rated", label: "Highest rated" },
          { value: "reviewed", label: "Most reviewed" },
        ]}
      />
      <button className="sr" type="submit">
        Sort
      </button>
    </form>
  );
}
