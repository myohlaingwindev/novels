"use client";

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
        <select id="novel-status" name="status" defaultValue={status} onChange={(event) => event.target.form?.requestSubmit()}>
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="unpublished">Unpublished</option>
        </select>
      </div>
      <div className="field">
        <label className="sr" htmlFor="novel-genre">
          Genre
        </label>
        <select id="novel-genre" name="genre" defaultValue={genre} onChange={(event) => event.target.form?.requestSubmit()}>
          <option value="">All genres</option>
          {genres.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
      <button className="sr" type="submit">
        Search
      </button>
    </form>
  );
}
