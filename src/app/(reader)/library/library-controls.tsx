"use client";

import { useSyncExternalStore } from "react";
import { Dropdown } from "@/components/dropdown";

function subscribe(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

const sections = [
  ["#reading", "Reading"],
  ["#saved", "Saved"],
] as const;

export function LibraryTabs() {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
  const current = hash === "#saved" ? "#saved" : "#reading";
  return (
    <nav className="tabs" aria-label="Library sections">
      {sections.map(([href, label]) => (
        <a key={href} href={href} aria-current={current === href ? "true" : undefined}>
          {label}
        </a>
      ))}
    </nav>
  );
}

export function SavedSort({ sort }: { sort: string }) {
  return (
    <form className="sort-form" method="get" action="/library#saved">
      <label className="sr" htmlFor="sort">
        Sort saved novels
      </label>
      <Dropdown
        id="sort"
        name="sort"
        defaultValue={sort}
        submitOnChange
        options={[
          { value: "added", label: "Recently added" },
          { value: "updated", label: "Recently updated" },
          { value: "title", label: "Title A–Z" },
        ]}
      />
      <button className="sr" type="submit">
        Sort
      </button>
    </form>
  );
}
