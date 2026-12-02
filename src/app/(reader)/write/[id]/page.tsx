import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { listChapters } from "@/services/novels/chapters";
import { listGenres } from "@/services/novels/genre";
import { listGlossary } from "@/services/novels/glossary";
import { getNovelById } from "@/services/novels/novels";
import { displayAuthor } from "@/services/reading/author";
import { deleteGlossaryAction, deleteNovelAction, updateNovelAction } from "@/controllers/write";
import { GlossaryForm } from "../glossary-form";
import { NovelForm } from "../novel-form";

export default async function EditNovelPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const user = await requireUser();
  const novelId = Number((await params).id);
  if (!Number.isInteger(novelId)) notFound();
  const novel = await getNovelById(await getDatabase(), novelId);
  if (!novel) notFound();
  if (novel.ownerId !== user.id) forbidden();
  const db = await getDatabase();
  const chapters = await listChapters(db, novel.id);
  const terms = await listGlossary(db, novel.id);
  const genres = await listGenres(db);
  const query = await searchParams;
  const q = query.q?.trim() ?? "";
  const status = query.status === "published" || query.status === "draft" ? query.status : "";
  const needle = q.toLowerCase();
  const shown = chapters.filter(
    (chapter) =>
      (!status || chapter.hidden === (status === "draft")) &&
      (!needle ||
        [String(chapter.number), chapter.title, chapter.titleMy].some((value) => value.toLowerCase().includes(needle))),
  );
  return (
    <main className="studio">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/write">My novels</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{novel.title}</span>
      </nav>
      <div className="studio-head">
        <h1>Edit novel</h1>
        <p>Update the story, its glossary, and its chapters. Readers only see a chapter that is in the library and has Burmese text.</p>
      </div>
      <div className="publish">
        <NovelForm
          action={updateNovelAction}
          id={novel.id}
          title={novel.title}
          description={novel.description}
          titleMy={novel.titleMy}
          descriptionMy={novel.descriptionMy}
          sourceTitle={novel.sourceTitle}
          sourceContent={novel.sourceContent}
          sourceAuthor={novel.sourceAuthor}
          originAuthor={novel.originAuthor}
          genre={novel.genre}
          selectedGenres={novel.genres}
          genres={genres}
          status={novel.status}
          language={novel.language}
          hidden={novel.hidden}
          authorName={displayAuthor(user)}
          submitLabel="Save novel"
        />
        <section className="panel" aria-labelledby="glossary">
          <h2 id="glossary">Glossary</h2>
          <p className="hint">Terms readers can match from the English source to Burmese.</p>
          <GlossaryForm novelId={novel.id} />
          {terms.length === 0 ? <p>No terms yet.</p> : null}
          <ul className="term-list">
            {terms.map((term) => (
              <li key={term.id}>
                <span>
                  <b>{term.source}</b> {term.burmese}
                  {term.note.trim() !== "" ? <span className="hint"> {term.note}</span> : null}
                </span>
                <form action={deleteGlossaryAction}>
                  <input type="hidden" name="termId" value={term.id} />
                  <input type="hidden" name="novelId" value={novel.id} />
                  <button className="btn2" type="submit">
                    Delete term
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel" aria-labelledby="chapters">
          <div className="panel-head">
            <h2 id="chapters">Chapters</h2>
            <Link className="btn" href={`/write/${novel.id}/chapters/new`}>
              New chapter
            </Link>
          </div>
          <form className="admin-filters" method="get" action="#chapters">
            <label className="sr" htmlFor="chapter-search">
              Search chapters
            </label>
            <div className="grow">
              <input id="chapter-search" name="q" type="search" defaultValue={q} placeholder="Search chapters" />
            </div>
            <label className="sr" htmlFor="chapter-status">
              Status
            </label>
            <div className="field">
              <select id="chapter-status" name="status" defaultValue={status}>
                <option value="">All statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <button className="btn2" type="submit">
              Search
            </button>
          </form>
          {chapters.length === 0 ? <p>No chapters yet.</p> : null}
          {chapters.length > 0 && shown.length === 0 ? <p>No chapters match.</p> : null}
          <div className="chapter-card">
            {shown.map((chapter, index) => (
              <Link
                key={chapter.id}
                className={index === 0 ? "chapter-row chapter-row-first" : "chapter-row"}
                href={`/write/${novel.id}/chapters/${chapter.id}`}
              >
                <span className="chapter-number">{chapter.number}</span>
                <span className="chapter-name">{chapter.titleMy.trim() || chapter.title}</span>
                <span className={chapter.hidden ? "status-draft" : "status-live"}>
                  {chapter.hidden ? "Draft" : "Published"}
                </span>
              </Link>
            ))}
          </div>
        </section>
        <form action={deleteNovelAction}>
          <input type="hidden" name="id" value={novel.id} />
          <button className="btn2" type="submit">
            Delete novel
          </button>
        </form>
      </div>
    </main>
  );
}
