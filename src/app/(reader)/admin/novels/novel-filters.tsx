"use client";

import { Dropdown } from "@/components/dropdown";

export function NovelFilters({
  q,
  status,
  genre,
  genres,
}: {
  q: string;
  status: string;
  genre: string;
  genres: { slug: string; label: string }[];
}) {
  return (
    <form className="admin-filters novel-filters" method="get">
      <label className="sr" htmlFor="novel-search">
        Search novels
      </label>
      <div className="grow">
        <input id="novel-search" name="q" type="search" defaultValue={q} placeholder="Search by title or author" />
      </div>
      <div className="field">
        <label className="sr" htmlFor="novel-status">
          Status
        </label>
        <Dropdown
          id="novel-status"
          name="status"
          defaultValue={status}
          submitOnChange
          options={[
            { value: "", label: "All statuses" },
            { value: "published", label: "Published" },
            { value: "draft", label: "Draft" },
            { value: "unpublished", label: "Unpublished" },
          ]}
        />
      </div>
      <div className="field">
        <label className="sr" htmlFor="novel-genre">
          Genre
        </label>
        <Dropdown
          id="novel-genre"
          name="genre"
          defaultValue={genre}
          submitOnChange
          options={[{ value: "", label: "All genres" }, ...genres.map((item) => ({ value: item.slug, label: item.label }))]}
        />
      </div>
      <button className="sr" type="submit">
        Search
      </button>
    </form>
  );
}
