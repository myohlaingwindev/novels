"use client";

export function GenreSort({ sort }: { sort: string }) {
  return (
    <form className="sort-form" method="get">
      <label htmlFor="sort">Sort by</label>
      <select id="sort" name="sort" defaultValue={sort} onChange={(event) => event.target.form?.requestSubmit()}>
        <option value="popular">Popular</option>
        <option value="newest">Newest</option>
        <option value="rated">Highest rated</option>
        <option value="reviewed">Most reviewed</option>
      </select>
      <button className="sr" type="submit">
        Sort
      </button>
    </form>
  );
}
