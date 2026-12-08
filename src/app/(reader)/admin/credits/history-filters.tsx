"use client";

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
        <select id="credit-type" name="kind" defaultValue={kind} onChange={(event) => event.target.form?.requestSubmit()}>
          <option value="">All types</option>
          <option value="daily">Daily claim</option>
          <option value="unlock">Chapter unlock</option>
          <option value="adjustment">Admin adjustment</option>
          <option value="promotion">Promotion</option>
        </select>
      </div>
      <button className="sr" type="submit">
        Search
      </button>
    </form>
  );
}
