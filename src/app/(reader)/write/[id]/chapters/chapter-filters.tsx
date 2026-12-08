"use client";

import { Dropdown } from "@/components/dropdown";

export function ChapterFilters({
  q,
  range,
  status,
  ranges,
}: {
  q: string;
  range: string;
  status: string;
  ranges: { value: string; label: string }[];
}) {
  return (
    <form className="chapter-filters" method="get">
      <label className="sr" htmlFor="chapter-search">
        Search chapters
      </label>
      <input id="chapter-search" name="q" type="search" defaultValue={q} placeholder="Search by number or title" />
      <label className="sr" htmlFor="chapter-range">
        Chapter range
      </label>
      <Dropdown
        id="chapter-range"
        name="range"
        defaultValue={range}
        submitOnChange
        options={[{ value: "", label: "All chapters" }, ...ranges]}
      />
      <label className="sr" htmlFor="chapter-status">
        Status
      </label>
      <Dropdown
        id="chapter-status"
        name="status"
        defaultValue={status}
        submitOnChange
        options={[
          { value: "", label: "All statuses" },
          { value: "published", label: "Published" },
          { value: "draft", label: "Draft" },
        ]}
      />
      <button className="sr" type="submit">
        Search
      </button>
    </form>
  );
}
