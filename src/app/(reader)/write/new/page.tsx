import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { listGenres } from "@/services/novels/genre";
import { displayAuthor } from "@/services/reading/author";
import { createNovelAction } from "@/controllers/write";
import { NovelForm } from "../novel-form";

export default async function NewNovelPage() {
  const user = await requireUser();
  const genres = await listGenres(await getDatabase());
  const genre = genres.find((item) => item.slug === "xianxia")?.slug ?? genres[0]?.slug ?? "xianxia";
  return (
    <main className="studio">
      <div className="studio-head">
        <h1>Publish a novel</h1>
        <p>Add your story details, then the first chapter. A draft stays out of the library.</p>
        <ol className="steps">
          <li aria-current="step">
            <b>1</b>Details
          </li>
          <li>
            <b>2</b>First chapter
          </li>
          <li>
            <b>3</b>Review &amp; publish
          </li>
        </ol>
      </div>
      <div className="publish">
        <NovelForm
          action={createNovelAction}
          title=""
          description=""
          titleMy=""
          descriptionMy=""
          sourceTitle=""
          sourceContent=""
          sourceAuthor=""
          originAuthor=""
          genre={genre}
          genres={genres}
          hidden
          slug=""
          authorName={displayAuthor(user)}
          submitLabel="Create novel"
        />
      </div>
    </main>
  );
}
