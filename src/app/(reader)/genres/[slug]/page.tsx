import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { NovelCard } from "@/components/reading/novel-card";
import { ResultPages } from "@/components/reading/result-pages";
import { activePromotions } from "@/services/credits/promotions";
import { familySlugs, genreLabels, listGenres } from "@/services/novels/genre";
import { catalogPageSize, chapterPage } from "@/services/reading/pages";
import { weeklyReaders } from "@/services/reading/popularity";
import { listNovelsForLibrary } from "@/services/reading/reading";
import { reviewStats } from "@/services/reading/reviews";
import { GenreSort } from "./genre-sort";
import { StateCard } from "@/components/state-card";

export default async function GenrePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string; page?: string }>;
}) {
  const user = await requireUser();
  const { slug } = await params;
  const query = await searchParams;
  const db = await getDatabase();
  const genreList = await listGenres(db);
  const genre = genreList.find((item) => item.slug === slug);
  if (!genre) notFound();
  const novels = await listNovelsForLibrary(db, user.id);
  const stats = await reviewStats(db);
  const readers = await weeklyReaders(db);
  const sitePromotion = (await activePromotions(db)).some((promotion) => promotion.scope === "all");
  const sort =
    query.sort === "newest" || query.sort === "rated" || query.sort === "reviewed" ? query.sort : "popular";
  // The chips belong to the top-level genre, whether it or one of its sub-genres is open.
  const parent = genreList.find((item) => item.slug === genre.parentSlug) ?? genre;
  const children = genreList.filter((item) => item.parentSlug === parent.slug);
  const inGenre = (genreSlug: string) => {
    const family = familySlugs(genreList, genreSlug);
    return novels.filter((novel) => novel.genres.some((item) => family.includes(item)));
  };
  const matched = inGenre(slug)
    .map((novel) => {
      const stat = stats.get(novel.id);
      return { ...novel, average: stat?.average ?? 0, reviewCount: stat?.count ?? 0 };
    })
    .sort((a, b) => {
      if (sort === "rated") return b.average - a.average || b.reviewCount - a.reviewCount || b.id - a.id;
      if (sort === "reviewed") return b.reviewCount - a.reviewCount || b.id - a.id;
      if (sort === "popular") return (readers.get(b.id) ?? 0) - (readers.get(a.id) ?? 0) || b.id - a.id;
      return b.id - a.id;
    });
  const paged = chapterPage(matched.length, Number(query.page ?? 1), catalogPageSize);
  const others = genreList.filter((item) => !item.parentSlug && item.slug !== parent.slug);

  return (
    <main className="library genre-page">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Discover</Link>
        <span aria-hidden="true">/</span>
        {parent !== genre ? (
          <>
            <Link href={`/genres/${parent.slug}`}>{parent.label}</Link>
            <span aria-hidden="true">/</span>
          </>
        ) : null}
        <span aria-current="page">{genre.label}</span>
      </nav>
      <section className="genre-banner">
        <div>
          <h1>{genre.label}</h1>
          {genre.description ? <p>{genre.description}</p> : null}
        </div>
        <span>
          {matched.length} {matched.length === 1 ? "novel" : "novels"}
        </span>
      </section>
      {children.length > 0 ? (
        <nav className="chips" aria-label="Sub-genres">
          {[parent, ...children].map((item) => (
            <Link
              key={item.id}
              className={item.slug === slug ? "chip chip-on" : "chip"}
              href={`/genres/${item.slug}`}
              aria-current={item.slug === slug ? "page" : undefined}
            >
              {item === parent ? `All ${item.label}` : item.label}
            </Link>
          ))}
        </nav>
      ) : null}
      <section>
        <div className="section-head">
          <h2>{sort === "popular" ? "Popular this week" : `${genre.label} novels`}</h2>
          <GenreSort key={`${slug}-${sort}`} sort={sort} />
        </div>
        {matched.length === 0 ? (
          <StateCard icon="library" title="No novels in this genre yet" text="There is more to read in the full library.">
            <Link className="btn" href="/">
              Browse novels
            </Link>
          </StateCard>
        ) : null}
        <div className="catalog">
          {matched.slice(paged.start, paged.end).map((novel) => (
            <NovelCard
              key={novel.id}
              novel={novel}
              kicker={genreLabels(genreList, novel.genres)}
              promo={sitePromotion}
              rating={novel}
            />
          ))}
        </div>
        <ResultPages page={paged.page} pages={paged.pages} href={(page) => `/genres/${slug}?sort=${sort}&page=${page}`} />
      </section>
      {others.length > 0 ? (
        <section>
          <h2>Other genres</h2>
          <div className="genre-links">
            {others.map((item) => (
              <Link key={item.id} href={`/genres/${item.slug}`}>
                {item.label}
                <span>{inGenre(item.slug).length}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
