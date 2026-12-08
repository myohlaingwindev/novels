import { forbidden } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { StateCard } from "@/components/state-card";
import { setNovelBlockedAction } from "@/controllers/admin/novels";
import { listNovelsForAdmin } from "@/services/novels/admin";
import { genreLabels, listGenres } from "@/services/novels/genre";
import { coverColor } from "@/services/reading/cover";
import { reviewDate } from "@/services/reading/reviews";
import { Pager } from "../pager";
import { AdminShell } from "../shell";
import { NovelFilters } from "./novel-filters";

export const metadata = { title: "Novels – Novelle Admin" };

const pageSize = 10;

const statuses = {
  published: ["Published", "pill pill-ok"],
  draft: ["Draft", "pill"],
  unpublished: ["Unpublished", "pill pill-no"],
} as const;

export default async function AdminNovelsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; genre?: string; page?: string }>;
}) {
  const user = await requireUser();
  if (user.role !== "admin") forbidden();
  const db = await getDatabase();
  const novels = await listNovelsForAdmin(db);
  const genres = await listGenres(db);
  const query = await searchParams;
  const q = query.q?.trim() ?? "";
  const status = Object.keys(statuses).find((id) => id === query.status) ?? "";
  const genre = genres.find((item) => item.slug === query.genre)?.slug ?? "";
  const needle = q.toLowerCase();
  const shown = novels.filter(
    (novel) =>
      (!status || novel.status === status) &&
      (!genre || novel.genres.includes(genre)) &&
      (!needle || [novel.title, novel.author].some((value) => value.toLowerCase().includes(needle))),
  );
  const requested = Number(query.page);
  const pages = Math.max(1, Math.ceil(shown.length / pageSize));
  const page = Number.isInteger(requested) ? Math.min(Math.max(requested, 1), pages) : 1;
  const filters: Record<string, string> = {};
  if (q) filters.q = q;
  if (status) filters.status = status;
  if (genre) filters.genre = genre;
  // An action returns to the same page of the same list.
  const back: Record<string, string> = { ...filters, page: String(page) };
  return (
    <AdminShell current="novels">
      <div className="admin-head">
        <h1>Novels</h1>
        <p>Unpublish novels or put them back on Novelle.</p>
      </div>
      <NovelFilters key={`${q}-${status}-${genre}`} q={q} status={status} genre={genre} genres={genres} />
      {shown.length === 0 ? (
        <StateCard
          icon="search"
          title={novels.length === 0 ? "No novels yet" : "No novels match"}
          text={novels.length === 0 ? "Novels from authors will show up here." : "Try a different word, status or genre."}
        />
      ) : (
        <div className="user-table admin-novel-table">
          <div className="user-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Novel</th>
                  <th scope="col">Genre</th>
                  <th scope="col">Status</th>
                  <th scope="col">Chapters</th>
                  <th scope="col">Updated</th>
                  <th scope="col">
                    <span className="sr">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.slice((page - 1) * pageSize, page * pageSize).map((novel) => {
                  const [label, tone] = statuses[novel.status];
                  const genreNames = genreLabels(genres, novel.genres);
                  const updated = reviewDate(novel.updatedAt);
                  return (
                    <tr key={novel.id}>
                      <td className="an-novel">
                        <div className="novel-cell">
                          <span className="novel-mark" style={{ background: coverColor(novel.slug) }} aria-hidden="true" />
                          <span>
                            <b>{novel.title}</b>
                            <small>{novel.author}</small>
                            <small className="an-meta">
                              {genreNames} · {novel.chapters} {novel.chapters === 1 ? "chapter" : "chapters"} · Updated {updated}
                            </small>
                          </span>
                        </div>
                      </td>
                      <td className="an-extra">{genreNames}</td>
                      <td className="an-status">
                        <span className={tone}>{label}</span>
                      </td>
                      <td className="an-extra">{novel.chapters}</td>
                      <td className="an-extra">{updated}</td>
                      <td className="an-action">
                        {novel.status === "draft" ? null : (
                          <form action={setNovelBlockedAction}>
                            <input type="hidden" name="novelId" value={novel.id} />
                            <input type="hidden" name="blocked" value={novel.status === "published" ? "true" : "false"} />
                            {Object.entries(back).map(([name, value]) => (
                              <input key={name} type="hidden" name={name} value={value} />
                            ))}
                            <button
                              className={novel.status === "published" ? "btn2 danger" : "btn2"}
                              type="submit"
                              aria-label={`${novel.status === "published" ? "Unpublish" : "Publish"} ${novel.title}`}
                            >
                              {novel.status === "published" ? "Unpublish" : "Publish"}
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <Pager
        page={page}
        pageSize={pageSize}
        total={shown.length}
        path="/admin/novels"
        query={filters}
        noun={shown.length === 1 ? "novel" : "novels"}
      />
    </AdminShell>
  );
}
