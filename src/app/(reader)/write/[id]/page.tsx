import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { listChapters } from "@/services/novels/chapters";
import { listGenres } from "@/services/novels/genre";
import { listGlossary } from "@/services/novels/glossary";
import { getNovelById } from "@/services/novels/novels";
import { displayAuthor } from "@/services/reading/author";
import { deleteGlossaryAction, updateNovelAction } from "@/controllers/write";
import { CoverEditor } from "./cover-editor";
import { DangerZone } from "./danger-zone";
import { GlossaryForm } from "../glossary-form";
import { NovelForm } from "../novel-form";

export default async function EditNovelPage({ params }: { params: Promise<{ id: string }> }) {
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
  return (
    <main className="studio">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/write">My novels</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{novel.title}</span>
      </nav>
      <div className="studio-head">
        <h1>Edit novel</h1>
        <p>Update the story, its glossary, and its chapters. Readers see a chapter that is in the library and has text, in English or Burmese.</p>
      </div>
      {novel.blocked ? (
        <p className="notice">An admin unpublished this novel. Readers cannot see it, and it stays out of the library.</p>
      ) : null}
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
        <CoverEditor novelId={novel.id} slug={novel.slug} title={novel.title} coverAt={novel.coverAt} />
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
            <Link className="btn" href={`/write/${novel.id}/chapters`}>
              Manage chapters
            </Link>
          </div>
          <p className="hint">
            {chapters.length} {chapters.length === 1 ? "chapter" : "chapters"}
          </p>
        </section>
        <DangerZone novelId={novel.id} title={novel.title} hidden={novel.hidden} />
      </div>
    </main>
  );
}
