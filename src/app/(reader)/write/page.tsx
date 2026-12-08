import Link from "next/link";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { genreLabels, listGenres } from "@/services/novels/genre";
import { coverColor } from "@/services/reading/cover";
import { reviewDate, reviewStats } from "@/services/reading/reviews";
import { listOwnedNovels } from "@/services/novels/novels";
import { PenNameForm } from "./pen-name-form";
import { StateCard } from "@/components/state-card";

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
    <main className="studio author-dashboard">
      <div className="studio-head row-head">
        <div>
          <h1>My novels</h1>
          <p>Manage your stories, chapters and readers’ feedback.</p>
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
      {novels.length === 0 ? (
        <StateCard icon="chapter" title="No novels yet" text="Publish your first novel and it will show up here.">
          <Link className="btn" href="/write/new">
            Publish a new novel
          </Link>
        </StateCard>
      ) : (
        <>
          <nav className="tabs" aria-label="Filter novels">
            {filters.map(([id, label]) => (
              <Link key={id} href={`/write?show=${id}`} aria-current={show === id ? "true" : undefined}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="user-table novel-table">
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
                    <tr className="empty-row">
                      <td colSpan={6}>No novels in this view.</td>
                    </tr>
                  ) : (
                    shown.map((novel) => {
                      const count = chapters.filter((chapter) => Number(chapter.novelId) === novel.id).length;
                      const rating = stats.get(novel.id)?.average.toFixed(1);
                      return (
                        <tr key={novel.id}>
                          <td className="cell-novel">
                            <div className="novel-cell">
                              <span className="novel-mark" style={{ background: coverColor(novel.slug) }} aria-hidden="true">
                                <b>{novel.title}</b>
                              </span>
                              <span>
                                <b>{novel.title}</b>
                                <small className="novel-genres">{genreLabels(genres, novel.genres)}</small>
                                <small className="card-meta">
                                  {count} {count === 1 ? "chapter" : "chapters"}
                                  {rating ? ` · ★ ${rating}` : ""}
                                </small>
                              </span>
                            </div>
                          </td>
                          <td className="cell-status">
                            <span className={novel.blocked ? "pill pill-no" : novel.hidden ? "pill" : "pill pill-ok"}>
                              {novel.blocked ? "Unpublished" : novel.hidden ? "Draft" : "Published"}
                            </span>
                          </td>
                          <td className="cell-extra">{count}</td>
                          <td className="cell-extra">{rating ?? "—"}</td>
                          <td className="cell-extra">{reviewDate(novel.updatedAt)}</td>
                          <td className="cell-actions">
                            <div className="row-actions">
                              <Link className="btn2" href={`/write/${novel.id}/chapters/new`}>
                                Add chapter
                              </Link>
                              <Link className="btn2" href={`/write/${novel.id}/chapters`}>
                                <span className="wide">Manage chapters</span>
                                <span className="narrow">Chapters</span>
                              </Link>
                              <Link className="btn2" href={`/write/${novel.id}`}>
                                <span className="wide">Edit details</span>
                                <span className="narrow">Details</span>
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <PenNameForm name={user.name} />
        </>
      )}
    </main>
  );
}
