import Link from "next/link";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { ContinueCard } from "@/components/reading/continue-card";
import { NovelCard } from "@/components/reading/novel-card";
import { genreLabels, listGenres } from "@/services/novels/genre";
import { listFavorites } from "@/services/reading/favorites";
import { novelsStillReading } from "@/services/reading/progress";
import { listNovelsForLibrary } from "@/services/reading/reading";
import { FavoriteButton } from "../favorite-button";

export default async function MyLibraryPage({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  const user = await requireUser();
  const db = await getDatabase();
  const reading = novelsStillReading(await listNovelsForLibrary(db, user.id));
  const genreList = await listGenres(db);
  const favorites = await listFavorites(db, user.id);
  const sort = (await searchParams).sort === "title" ? "title" : "added";
  const saved = sort === "title" ? [...favorites].sort((a, b) => a.title.localeCompare(b.title)) : favorites;

  return (
    <main className="library">
      <h1>My library</h1>
      <section className="library-section">
        <div className="section-head">
          <h2>Continue reading</h2>
        </div>
        {reading.length === 0 ? (
          <p>
            You have not started a novel yet. <Link href="/">Browse the library</Link>.
          </p>
        ) : (
          <div className="continue-list">
            {reading.map((novel) => (
              <ContinueCard key={novel.id} novel={novel} />
            ))}
          </div>
        )}
      </section>
      <section className="library-section">
        <div className="section-head">
          <h2>Saved novels</h2>
          <form className="sort-form" method="get">
            <label className="sr" htmlFor="sort">
              Sort saved novels
            </label>
            <select id="sort" name="sort" defaultValue={sort}>
              <option value="added">Recently added</option>
              <option value="title">Title A–Z</option>
            </select>
            <button className="btn2" type="submit">
              Sort
            </button>
          </form>
        </div>
        {saved.length === 0 ? (
          <p>
            No saved novels yet. <Link href="/">Browse the library</Link>.
          </p>
        ) : (
          <div className="catalog">
            {saved.map((novel) => (
              <div className="card-wrap" key={novel.id}>
                <NovelCard novel={novel} kicker={genreLabels(genreList, novel.genres)} />
                <FavoriteButton saved novelId={novel.id} slug={novel.slug} />
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
