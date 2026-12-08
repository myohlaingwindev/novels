import Link from "next/link";
import { requireUser } from "@/services/auth/current";
import { activePromotions } from "@/services/credits/promotions";
import { getDatabase } from "@/db/client";
import { familySlugs, genreLabels, genreTree, listGenres } from "@/services/novels/genre";
import { NovelCard } from "@/components/reading/novel-card";
import { ResultPages } from "@/components/reading/result-pages";
import { ContinueCard } from "@/components/reading/continue-card";
import { catalogPageSize, chapterPage } from "@/services/reading/pages";
import { novelsStillReading } from "@/services/reading/progress";
import { listNovelsForLibrary } from "@/services/reading/reading";
import { reviewStats } from "@/services/reading/reviews";
import { StateCard } from "@/components/state-card";
import { DiscoverForm, FilterButton, FilterSheet, SheetClose } from "./discover-form";
import { Dropdown } from "@/components/dropdown";

type Query = {
  genre?: string | string[];
  status?: string;
  language?: string;
  promo?: string;
  q?: string;
  sort?: string;
  page?: string;
};

function many(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return (Array.isArray(value) ? value : [value]).filter(Boolean);
}

function libraryHref(query: Query, patch: Partial<Query> = {}) {
  const next = { ...query, ...patch };
  const params = new URLSearchParams();
  for (const genre of many(next.genre)) params.append("genre", genre);
  if (next.status && next.status !== "any") params.set("status", next.status);
  if (next.language && next.language !== "any") params.set("language", next.language);
  if (next.promo === "1") params.set("promo", "1");
  if (next.q?.trim()) params.set("q", next.q.trim());
  if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
  if (next.page && next.page !== "1") params.set("page", next.page);
  const search = params.toString();
  return search ? `/?${search}` : "/";
}

export default async function LibraryPage({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await requireUser();
  const db = await getDatabase();
  const novels = await listNovelsForLibrary(db, user.id);
  const stats = await reviewStats(db);
  const genreList = await listGenres(db);
  const promotions = await activePromotions(db);
  const query = await searchParams;
  const selected = many(query.genre).filter((slug) => genreList.some((genre) => genre.slug === slug));
  const status = query.status === "ongoing" || query.status === "completed" ? query.status : "any";
  const language = query.language === "english" || query.language === "thai" ? query.language : "any";
  const promo = query.promo === "1";
  const q = query.q?.trim() ?? "";
  const sort = query.sort === "rated" || query.sort === "reviewed" ? query.sort : "newest";
  const needle = q.toLowerCase();
  const wanted = selected.flatMap((slug) => familySlugs(genreList, slug));
  const sitePromotion = promotions.some((promotion) => promotion.scope === "all");
  const ranked = novels.map((novel) => {
    const stat = stats.get(novel.id);
    return { ...novel, average: stat?.average ?? 0, reviewCount: stat?.count ?? 0 };
  });
  const matched = ranked.filter((novel) => {
    if (selected.length > 0 && !novel.genres.some((slug) => wanted.includes(slug))) return false;
    if (status !== "any" && novel.status !== status) return false;
    if (language !== "any" && novel.language !== language) return false;
    if (promo && !sitePromotion) return false;
    if (!needle) return true;
    return [novel.title, novel.authorName, novel.originAuthor].some((value) => value.toLowerCase().includes(needle));
  });
  const shown = [...matched].sort((a, b) => {
    if (sort === "rated") return b.average - a.average || b.reviewCount - a.reviewCount || b.id - a.id;
    if (sort === "reviewed") return b.reviewCount - a.reviewCount || b.id - a.id;
    return b.id - a.id;
  });
  const paged = chapterPage(shown.length, Number(query.page ?? 1), catalogPageSize);
  const reading = novelsStillReading(novels);
  const latest = reading[0];
  const filterCount = selected.length + (status !== "any" ? 1 : 0) + (language !== "any" ? 1 : 0) + (promo ? 1 : 0);
  const current: Query = { genre: selected, status, language, promo: promo ? "1" : undefined, q, sort };

  return (
    <main className="library">
      <h1>Discover novels</h1>
      <DiscoverForm>
        <FilterSheet>
          <div className="filters-head">
            <h2>Filters</h2>
            <span className="filters-actions">
              <Link href="/">Reset</Link>
              <SheetClose />
            </span>
          </div>
          <fieldset>
            <legend>Genre</legend>
            {genreTree(genreList).map((item) => (
              <label key={item.id} className={item.parentSlug ? "sub-genre" : undefined}>
                <input type="checkbox" name="genre" value={item.slug} defaultChecked={selected.includes(item.slug)} />
                {item.label}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Status</legend>
            <label>
              <input type="radio" name="status" value="any" defaultChecked={status === "any"} /> Any
            </label>
            <label>
              <input type="radio" name="status" value="ongoing" defaultChecked={status === "ongoing"} /> Ongoing
            </label>
            <label>
              <input type="radio" name="status" value="completed" defaultChecked={status === "completed"} /> Completed
            </label>
          </fieldset>
          <div className="field">
            <label htmlFor="language">Language</label>
            <Dropdown
              id="language"
              name="language"
              defaultValue={language}
              options={[
                { value: "any", label: "Any" },
                { value: "english", label: "English" },
                { value: "thai", label: "Thai" },
              ]}
            />
          </div>
          <label>
            <input type="checkbox" name="promo" value="1" defaultChecked={promo} /> Has a promotion
          </label>
        </FilterSheet>
        <section className="results">
          <div className="discover-search">
            <label className="sr" htmlFor="q">
              Search novels
            </label>
            <input id="q" name="q" type="search" placeholder="Search title or author" defaultValue={q} />
            <FilterButton count={filterCount} />
            <label className="sr" htmlFor="sort">
              Sort by
            </label>
            <Dropdown
              id="sort"
              name="sort"
              defaultValue={sort}
              options={[
                { value: "newest", label: "Newest" },
                { value: "rated", label: "Highest rated" },
                { value: "reviewed", label: "Most reviewed" },
              ]}
            />
            <button className="btn" type="submit">
              Search
            </button>
          </div>
          <div className="result-bar">
            <div className="chips">
              {selected.map((slug) => {
                const item = genreList.find((genre) => genre.slug === slug);
                return (
                  <Link key={slug} className="chip" href={libraryHref(current, { genre: selected.filter((value) => value !== slug) })}>
                    {item?.label ?? slug} ✕
                  </Link>
                );
              })}
            </div>
            <span className="result-count">
              {shown.length} {shown.length === 1 ? "novel" : "novels"}
            </span>
          </div>
          {shown.length > 0 ? null : novels.length === 0 ? (
            <StateCard icon="library" title="No novels yet" text="New novels will show up here." />
          ) : (
            <StateCard icon="search" title="No novels found" text="Try a different word, or clear some filters.">
              <Link className="btn" href="/">
                Clear filters
              </Link>
            </StateCard>
          )}
          <div className="catalog">
            {shown.slice(paged.start, paged.end).map((novel) => (
              <NovelCard
                key={novel.id}
                novel={novel}
                kicker={genreLabels(genreList, novel.genres)}
                promo={sitePromotion}
                rating={novel}
              />
            ))}
          </div>
          <ResultPages page={paged.page} pages={paged.pages} href={(page) => libraryHref(current, { page: String(page) })} />
        </section>
      </DiscoverForm>
      {latest ? (
        <section className="library-continue">
          <div className="section-head">
            <h2>Continue reading</h2>
            {reading.length > 1 ? <Link href="/library">View all</Link> : null}
          </div>
          <ContinueCard novel={latest} />
        </section>
      ) : null}
    </main>
  );
}
