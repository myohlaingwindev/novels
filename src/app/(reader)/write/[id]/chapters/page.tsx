import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { listChapters } from "@/services/novels/chapters";
import { getNovelById } from "@/services/novels/novels";
import { coverColor } from "@/services/reading/cover";
import { reviewDate } from "@/services/reading/reviews";
import { Pager } from "../../../admin/pager";
import { ChapterFilters } from "./chapter-filters";
import { ChapterTable } from "./chapter-table";
import { SearchReplace } from "./search-replace";
import { StateCard } from "@/components/state-card";

const pageSize = 20;
const rangeSize = 500;

function words(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export default async function ManageChaptersPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; status?: string; range?: string; page?: string; skipped?: string }>;
}) {
  const user = await requireUser();
  const novelId = Number((await params).id);
  if (!Number.isInteger(novelId)) notFound();
  const db = await getDatabase();
  const novel = await getNovelById(db, novelId);
  if (!novel) notFound();
  if (novel.ownerId !== user.id) forbidden();
  const chapters = await listChapters(db, novel.id);
  const query = await searchParams;
  const q = query.q?.trim() ?? "";
  const status = query.status === "published" || query.status === "draft" ? query.status : "";
  const highest = chapters[chapters.length - 1]?.number ?? 0;
  const ranges = Array.from({ length: Math.ceil(highest / rangeSize) }, (_, index) => {
    const start = index * rangeSize + 1;
    return { value: String(start), label: `Chapters ${start}–${start + rangeSize - 1}` };
  });
  const range = ranges.some((option) => option.value === query.range) ? query.range! : "";
  const needle = q.toLowerCase();
  const matches = chapters.filter(
    (chapter) =>
      (!status || chapter.hidden === (status === "draft")) &&
      (!range || (chapter.number >= Number(range) && chapter.number < Number(range) + rangeSize)) &&
      (!needle ||
        [String(chapter.number), chapter.title, chapter.titleMy].some((value) => value.toLowerCase().includes(needle))),
  );
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const requested = Number(query.page);
  const page = Number.isInteger(requested) ? Math.min(Math.max(requested, 1), pages) : 1;
  const filters: Record<string, string> = {};
  if (q) filters.q = q;
  if (range) filters.range = range;
  if (status) filters.status = status;
  const view = new URLSearchParams(page > 1 ? { ...filters, page: String(page) } : filters).toString();
  const rows = matches.slice((page - 1) * pageSize, page * pageSize).map((chapter) => ({
    id: chapter.id,
    number: chapter.number,
    title: chapter.titleMy.trim() || chapter.title,
    hidden: chapter.hidden,
    words: words(chapter.bodyMy),
    updated: reviewDate(chapter.updatedAt),
    first: chapter.number === chapters[0].number,
    last: chapter.number === highest,
  }));
  const count = `${chapters.length} ${chapters.length === 1 ? "chapter" : "chapters"}`;
  const skipped = Number(query.skipped) || 0;
  return (
    <main className="studio chapter-manager">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/write">My novels</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/write/${novel.id}`}>{novel.title}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Chapters</span>
      </nav>
      <div className="studio-head row-head">
        <div>
          <h1>Manage chapters</h1>
          <p>
            {novel.title} · {count}
          </p>
        </div>
        <Link className="btn" href={`/write/${novel.id}/chapters/new`}>
          Add chapter
        </Link>
      </div>
      {skipped > 0 && (
        <p className="notice" role="status">
          {skipped} {skipped === 1 ? "chapter was" : "chapters were"} not published because they have no text yet.
        </p>
      )}
      <div className="with-side">
        <div className="with-side-main">
          {chapters.length === 0 ? (
            <StateCard icon="chapter" title="No chapters yet" text="Add your first chapter to publish this novel.">
              <Link className="btn" href={`/write/${novel.id}/chapters/new`}>
                Add chapter
              </Link>
            </StateCard>
          ) : (
            <>
              <SearchReplace novelId={novel.id} />
              <ChapterFilters key={view} q={q} range={range} status={status} ranges={ranges} />
              <ChapterTable
                // Remounting after an action clears the selection and closes the dialog.
                key={`${page}|${matches.map((chapter) => `${chapter.id}:${chapter.number}:${chapter.hidden}`).join()}`}
                novelId={novel.id}
                view={view}
                rows={rows}
                matchIds={matches.map((chapter) => chapter.id)}
                empty="No chapters match."
              />
              <Pager
                page={page}
                pageSize={pageSize}
                total={matches.length}
                path={`/write/${novel.id}/chapters`}
                query={filters}
                noun={matches.length === 1 ? "chapter" : "chapters"}
              />
            </>
          )}
        </div>
        <aside className="with-side-aside">
          <div className="panel novel-summary">
            <div className="novel-swatch" style={{ background: coverColor(novel.slug) }} />
            <div>
              <h2>{novel.title}</h2>
              <span className="novel-count">{count}</span>
              <span className={novel.blocked ? "pill pill-no" : novel.hidden ? "pill" : "pill pill-ok"}>
                {novel.blocked ? "Unpublished" : novel.hidden ? "Draft" : "Published"}
              </span>
            </div>
          </div>
          <div className="panel tips">
            <h2>Tips</h2>
            <ul>
              <li>Use Order to move a chapter up or down.</li>
              <li>Readers only see a published chapter that has Burmese text.</li>
              <li>Deleting a chapter cannot be undone.</li>
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}
