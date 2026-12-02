import Link from "next/link";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { genreLabels, listGenres } from "@/services/novels/genre";
import { reviewDate, reviewStats } from "@/services/reading/reviews";
import { listOwnedNovels } from "@/services/novels/novels";
import { GenreManager } from "./genre-form";
import { PenNameForm } from "./pen-name-form";

const filters = [
  ["all", "All"],
  ["published", "Published"],
  ["drafts", "Drafts"],
] as const;

export default async function WriteIndexPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const user = await requireUser();
  const db = await getDatabase();
  const novels = await listOwnedNovels(db, user.id);
  const genres = await listGenres(db);
  const requested = (await searchParams).show;
  const show = requested === "published" || requested === "drafts" ? requested : "all";
  const shown = novels.filter((novel) => show === "all" || novel.hidden === (show === "drafts"));
  const chapters = await db.chapter.findMany({
    where: { novel: { ownerId: user.id } },
    select: { novelId: true, hidden: true },
  });
  const stats = await reviewStats(db);
  const published = chapters.filter((chapter) => !chapter.hidden).length;
  const reviewCount = novels.reduce((total, novel) => total + (stats.get(novel.id)?.count ?? 0), 0);
  return (
    <main className="studio">
      <div className="studio-head row-head">
        <div>
          <h1>My novels</h1>
          <p>Manage your stories and chapters. Drafts stay private until you put them in the library.</p>
        </div>
        <Link className="btn" href="/write/new">
          Publish a new novel
        </Link>
      </div>
      <div className="stat-cards">
        <div>
          <span>Novels</span>
          <b>{novels.length}</b>
        </div>
        <div>
          <span>Chapters published</span>
          <b>{published}</b>
        </div>
        <div>
          <span>Reviews</span>
          <b>{reviewCount}</b>
        </div>
      </div>
      <PenNameForm name={user.name} />
      <nav className="tabs" aria-label="Filter novels">
        {filters.map(([id, label]) => (
          <Link key={id} href={`/write?show=${id}`} aria-current={show === id ? "true" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      <div className="user-table">
        <div className="user-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Novel</th>
                <th scope="col">Status</th>
                <th scope="col">Chapters</th>
                <th scope="col">Rating</th>
                <th scope="col">Updated</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 ? (
                <tr>
                  <td colSpan={6}>{novels.length === 0 ? "No novels yet." : "No novels in this view."}</td>
                </tr>
              ) : (
                shown.map((novel) => (
                  <tr key={novel.id}>
                    <td>
                      <b>{novel.title}</b>
                      <small className="hint block">{genreLabels(genres, novel.genres)}</small>
                    </td>
                    <td>
                      <span className={novel.hidden ? "pill" : "pill pill-ok"}>{novel.hidden ? "Draft" : "Published"}</span>
                    </td>
                    <td>{chapters.filter((chapter) => Number(chapter.novelId) === novel.id).length}</td>
                    <td>{stats.get(novel.id)?.average.toFixed(1) ?? "—"}</td>
                    <td>{reviewDate(novel.updatedAt)}</td>
                    <td>
                      <div className="row-actions">
                        <Link className="btn2" href={`/write/${novel.id}/chapters/new`}>
                          Add chapter
                        </Link>
                        <Link className="btn2" href={`/write/${novel.id}#chapters`}>
                          Manage chapters
                        </Link>
                        <Link className="btn2" href={`/write/${novel.id}`}>
                          Edit details
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="publish">
        <GenreManager genres={genres} />
      </div>
    </main>
  );
}
