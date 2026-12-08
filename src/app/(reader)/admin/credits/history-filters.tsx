"use client";

import { Dropdown } from "@/components/dropdown";

export function HistoryFilters({ q, kind }: { q: string; kind: string }) {
  return (
    <form className="admin-filters credit-filters" method="get">
      <label className="sr" htmlFor="credit-search">
        Search by user email
      </label>
      <div className="grow">
        <input id="credit-search" name="q" type="search" defaultValue={q} placeholder="Search by user email" />
      </div>
      <div className="field">
        <label htmlFor="credit-type">Type</label>
        <Dropdown
          id="credit-type"
          name="kind"
          defaultValue={kind}
          submitOnChange
          options={[
            { value: "", label: "All types" },
            { value: "daily", label: "Daily claim" },
            { value: "unlock", label: "Chapter unlock" },
            { value: "adjustment", label: "Admin adjustment" },
            { value: "promotion", label: "Promotion" },
          ]}
        />
      </div>
      <button className="sr" type="submit">
        Search
      </button>
    </form>
  );
}
