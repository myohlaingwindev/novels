"use client";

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
  const submit = (event: React.ChangeEvent<HTMLSelectElement>) => event.target.form?.requestSubmit();
  return (
    <form className="chapter-filters" method="get">
      <label className="sr" htmlFor="chapter-search">
        Search chapters
      </label>
      <input id="chapter-search" name="q" type="search" defaultValue={q} placeholder="Search by number or title" />
      <label className="sr" htmlFor="chapter-range">
        Chapter range
      </label>
      <select id="chapter-range" name="range" defaultValue={range} onChange={submit}>
        <option value="">All chapters</option>
        {ranges.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <label className="sr" htmlFor="chapter-status">
        Status
      </label>
      <select id="chapter-status" name="status" defaultValue={status} onChange={submit}>
        <option value="">All statuses</option>
        <option value="published">Published</option>
        <option value="draft">Draft</option>
      </select>
      <button className="sr" type="submit">
        Search
      </button>
    </form>
  );
}
