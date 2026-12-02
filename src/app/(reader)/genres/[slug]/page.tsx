import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { NovelCard } from "@/components/reading/novel-card";
import { ResultPages } from "@/components/reading/result-pages";
import { activePromotions } from "@/services/credits/promotions";
import { genreLabels, listGenres } from "@/services/novels/genre";
import { catalogPageSize, chapterPage } from "@/services/reading/pages";
import { listNovelsForLibrary } from "@/services/reading/reading";
import { reviewStats } from "@/services/reading/reviews";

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
  const sitePromotion = (await activePromotions(db)).some((promotion) => promotion.scope === "all");
  const sort = query.sort === "rated" || query.sort === "reviewed" ? query.sort : "newest";
  const matched = novels
    .filter((novel) => novel.genres.includes(slug))
    .map((novel) => {
      const stat = stats.get(novel.id);
      return { ...novel, average: stat?.average ?? 0, reviewCount: stat?.count ?? 0 };
    })
    .sort((a, b) => {
      if (sort === "rated") return b.average - a.average || b.reviewCount - a.reviewCount || b.id - a.id;
      if (sort === "reviewed") return b.reviewCount - a.reviewCount || b.id - a.id;
      return b.id - a.id;
    });
  const paged = chapterPage(matched.length, Number(query.page ?? 1), catalogPageSize);
  const others = genreList.filter((item) => item.slug !== slug);

  return (
    <main className="library genre-page">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Discover</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{genre.label}</span>
      </nav>
      <section className="genre-banner">
        <h1>{genre.label}</h1>
        <span>
          {matched.length} {matched.length === 1 ? "novel" : "novels"}
        </span>
      </section>
      <section>
        <div className="section-head">
          <h2>{genre.label} novels</h2>
          <form className="sort-form" method="get">
            <label className="sr" htmlFor="sort">
              Sort by
            </label>
            <select id="sort" name="sort" defaultValue={sort}>
              <option value="newest">Newest</option>
              <option value="rated">Highest rated</option>
              <option value="reviewed">Most reviewed</option>
            </select>
            <button className="btn2" type="submit">
              Sort
            </button>
          </form>
        </div>
        {matched.length === 0 ? <p>No novels in this genre yet.</p> : null}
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
                <span>{novels.filter((novel) => novel.genres.includes(item.slug)).length}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
