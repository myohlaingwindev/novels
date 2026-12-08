import Link from "next/link";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { ContinueCard } from "@/components/reading/continue-card";
import { NovelCard } from "@/components/reading/novel-card";
import { genreLabels, listGenres } from "@/services/novels/genre";
import { listFavorites } from "@/services/reading/favorites";
import { reviewStats } from "@/services/reading/reviews";
import { novelsStillReading } from "@/services/reading/progress";
import { listNovelsForLibrary } from "@/services/reading/reading";
import { FavoriteButton } from "../favorite-button";
import { LibraryTabs, SavedSort } from "./library-controls";
import { StateCard } from "@/components/state-card";

export default async function MyLibraryPage({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  const user = await requireUser();
  const db = await getDatabase();
  const reading = novelsStillReading(await listNovelsForLibrary(db, user.id));
  const genreList = await listGenres(db);
  const favorites = await listFavorites(db, user.id);
  const stats = await reviewStats(db);
  const requested = (await searchParams).sort;
  const sort = requested === "title" || requested === "updated" ? requested : "added";
  const saved = [...favorites];
  if (sort === "title") saved.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "updated") saved.sort((a, b) => b.latestChapterAt - a.latestChapterAt);

  return (
    <main className="library my-library">
      <h1>My library</h1>
      <LibraryTabs />
      <section className="library-section" id="reading">
        <div className="section-head">
          <h2>Continue reading</h2>
        </div>
        {reading.length === 0 ? (
          <StateCard icon="library" title="Nothing in progress" text="Start a novel and it will show up here.">
            <Link className="btn" href="/">
              Browse novels
            </Link>
          </StateCard>
        ) : (
          <div className="continue-list">
            {reading.map((novel) => (
              <ContinueCard
                key={novel.id}
                novel={novel}
                actionLabel={
                  <>
                    <span className="wide">Resume reading</span>
                    <span className="narrow">Resume</span>
                  </>
                }
              />
            ))}
          </div>
        )}
      </section>
      <section className="library-section" id="saved">
        <div className="section-head">
          <h2>Saved novels</h2>
          <SavedSort sort={sort} />
        </div>
        {saved.length === 0 ? (
          <StateCard icon="library" title="Your library is empty" text="Save a novel and it will show up here.">
            <Link className="btn" href="/">
              Browse novels
            </Link>
          </StateCard>
        ) : (
          <div className="catalog">
            {saved.map((novel) => {
              const rating = stats.get(novel.id)?.average.toFixed(1);
              return (
                <div className="card-wrap" key={novel.id}>
                  <NovelCard novel={novel} kicker={genreLabels(genreList, novel.genres)} showChapters={false} />
                  {rating ? <div className="saved-rating">★ {rating}</div> : null}
                  <FavoriteButton saved novelId={novel.id} slug={novel.slug} />
                  {novel.hasNewChapter ? <span className="new-badge">New chapter</span> : null}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
