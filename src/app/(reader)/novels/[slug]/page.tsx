import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { genreLabel, genreLabels, listGenres } from "@/services/novels/genre";
import { authorInitials } from "@/services/reading/author";
import { Cover } from "@/components/reading/cover-card";
import { CreditLines } from "@/components/reading/credit-lines";
import { chapterPage, chapterPageSize } from "@/services/reading/pages";
import { isFavorite } from "@/services/reading/favorites";
import { getNovelDetail, listNovelsForLibrary } from "@/services/reading/reading";
import { relatedNovels } from "@/services/reading/related";
import { reviewDate, ratingSummary, reviewReasons, reviewsOnNovel, starMarks } from "@/services/reading/reviews";
import { FavoriteButton } from "../../favorite-button";
import { reportReviewAction } from "@/controllers/reviews";
import { coverColor } from "@/services/reading/cover";
import { ReviewBox } from "./review-box";
import { ShareButton } from "./share-button";
import { StateCard } from "@/components/state-card";
import { Dropdown } from "@/components/dropdown";

export default async function NovelPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; order?: string; jump?: string }>;
}) {
  const user = await requireUser();
  const { slug } = await params;
  const query = await searchParams;
  const db = await getDatabase();
  const detail = await getNovelDetail(db, slug, user.id);
  const genreList = await listGenres(db);
  if (!detail.ok) notFound();
  const library = await listNovelsForLibrary(db, user.id);
  const order = query.order === "oldest" ? "oldest" : "newest";
  const ordered = order === "oldest" ? detail.chapters : [...detail.chapters].reverse();
  const jumpIndex = query.jump ? ordered.findIndex((chapter) => chapter.number === Number(query.jump)) : -1;
  const requested = jumpIndex >= 0 ? Math.floor(jumpIndex / chapterPageSize) + 1 : Number(query.page);
  const window = chapterPage(ordered.length, Number.isInteger(requested) ? requested : 1);
  const chapters = ordered.slice(window.start, window.end);
  const ranges = Array.from({ length: window.pages }, (_, index) => {
    const slice = ordered.slice(index * chapterPageSize, (index + 1) * chapterPageSize);
    return { page: index + 1, first: slice[0]?.number, last: slice[slice.length - 1]?.number };
  });
  const pageHref = (page: number) => `/novels/${detail.novel.slug}?order=${order}&page=${page}#chapters`;
  const startNumber = detail.chapters[0]?.number ?? null;
  const readNumber = detail.continueNumber ?? startNumber;
  const authorCount = library.filter((novel) => novel.ownerId === detail.novel.ownerId).length;
  const related = relatedNovels(library, detail.novel.slug, detail.novel.genres);
  const genre = genreLabels(genreList, detail.novel.genres);
  const saved = await isFavorite(db, user.id, detail.novel.id);
  const reviews = await reviewsOnNovel(db, detail.novel.id, user.id);
  const canReview = detail.continueNumber !== null || reviews.mine !== null;
  const summary = ratingSummary(reviews.list);
  const status = library.find((item) => item.id === detail.novel.id)?.status === "completed" ? "Completed" : "Ongoing";

  return (
    <main className="novel">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Discover</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/genres/${detail.novel.genre}`}>{genreLabel(genreList, detail.novel.genre)}</Link>
        <span aria-hidden="true">/</span>
        <span>{detail.novel.title}</span>
      </nav>
      <section className="novel-hero">
        <div className="novel-cover">
          <Cover
            slug={detail.novel.slug}
            title={detail.novel.title}
            coverAt={detail.novel.coverAt}
            kicker={genre}
            credit={{ originAuthor: detail.novel.originAuthor, authorName: detail.novel.authorName }}
          />
        </div>
        <div className="novel-copy">
          <span className="kicker">{genre} novel</span>
          <h1>{detail.novel.title}</h1>
          <div className="byline">
            by <strong>{detail.novel.originAuthor.trim() || detail.novel.authorName}</strong>
            {detail.novel.originAuthor.trim() ? <span> · Published by {detail.novel.authorName}</span> : null}
          </div>
          <div className="stats">
            <div>
              <div className="stat-label">Chapters</div>
              <div className="stat-value">{detail.chapters.length}</div>
            </div>
            <div>
              <div className="stat-label">Status</div>
              <div className="stat-value">{status}</div>
            </div>
            <div>
              <div className="stat-label">Language</div>
              <div className="stat-value">Burmese</div>
            </div>
          </div>
          <div className="novel-actions">
            {readNumber !== null ? (
              <Link className="btn" href={`/novels/${detail.novel.slug}/chapters/${readNumber}`}>
                {detail.continueNumber !== null ? "Continue" : "Start reading"}
              </Link>
            ) : null}
            <FavoriteButton saved={saved} novelId={detail.novel.id} slug={detail.novel.slug} />
            <ShareButton title={detail.novel.title} />
          </div>
          {detail.novel.description ? <p className="synopsis">{detail.novel.description}</p> : null}
          <div className="tags">
            {detail.novel.genres.map((slug) => (
              <Link key={slug} className="tag" href={`/genres/${slug}`}>
                {genreLabel(genreList, slug)}
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="novel-body">
        <div className="novel-chapters">
          <nav className="tabs" id="chapters" aria-label="Novel sections">
            <a href="#chapters" aria-current="true">
              Chapters
            </a>
            <a href="#about">About</a>
            <a href="#reviews">Reviews</a>
          </nav>
          <form className="chapter-tools" method="get" action="#chapters">
              <label className="sr" htmlFor="chapter-order">
                Sort chapters
              </label>
              <Dropdown
                id="chapter-order"
                name="order"
                defaultValue={order}
                options={[
                  { value: "newest", label: "Newest first" },
                  { value: "oldest", label: "Oldest first" },
                ]}
              />
              {window.pages > 1 ? (
                <>
                  <label className="sr" htmlFor="chapter-range">
                    Chapter range
                  </label>
                  <Dropdown
                    id="chapter-range"
                    name="page"
                    defaultValue={String(window.page)}
                    key={window.page}
                    options={ranges.map((range) => ({ value: String(range.page), label: `Chapters ${range.first}–${range.last}` }))}
                  />
                </>
              ) : null}
              <label className="sr" htmlFor="chapter-jump">
                Jump to chapter number
              </label>
              <input id="chapter-jump" name="jump" type="number" min={1} placeholder="Jump to #" />
              <button className="btn2" type="submit">
                Go
              </button>
          </form>
          {query.jump && jumpIndex < 0 ? <p className="error">There is no chapter {query.jump}.</p> : null}
          <div className="chapter-card">
            <div className="chapter-row chapter-head" aria-hidden="true">
              <span className="chapter-number">#</span>
              <span className="chapter-name">Title</span>
              <span>Added</span>
            </div>
            {chapters.map((chapter) => (
              <Link
                key={chapter.id}
                className="chapter-row"
                href={`/novels/${detail.novel.slug}/chapters/${chapter.number}`}
              >
                <span className="chapter-number">{chapter.number}</span>
                <span className="chapter-name">{chapter.title}</span>
                <span className="chapter-date">{reviewDate(chapter.createdAt)}</span>
              </Link>
            ))}
            <nav className="pager" aria-label="Chapter pages">
              <span>
                {window.total === 0
                  ? "No chapters yet"
                  : `Chapters ${window.from}–${window.to} of ${window.total}`}
              </span>
              <div className="pager-buttons">
                {window.page > 1 ? (
                  <Link className="pg" href={pageHref(window.page - 1)} aria-label="Previous page">
                    ‹
                  </Link>
                ) : (
                  <span className="pg pg-off" aria-hidden="true">
                    ‹
                  </span>
                )}
                {Array.from({ length: window.pages }, (_, index) => index + 1).map((page) => (
                  <Link
                    key={page}
                    className={page === window.page ? "pg pg-on" : "pg"}
                    href={pageHref(page)}
                    aria-label={`Page ${page}`}
                    aria-current={page === window.page ? "page" : undefined}
                  >
                    {page}
                  </Link>
                ))}
                {window.page < window.pages ? (
                  <Link className="pg" href={pageHref(window.page + 1)} aria-label="Next page">
                    ›
                  </Link>
                ) : (
                  <span className="pg pg-off" aria-hidden="true">
                    ›
                  </span>
                )}
              </div>
            </nav>
          </div>
        </div>
        <aside className="author-card" id="about">
          <h2>About the author</h2>
          <div className="author-row">
            <div className="avatar" aria-hidden="true">
              {authorInitials(detail.novel.authorName)}
            </div>
            <div>
              <div className="author-name">{detail.novel.authorName}</div>
              <div className="card-meta">{authorCount} novels</div>
            </div>
          </div>
        </aside>
      </section>
      <section className="reviews" id="reviews" aria-labelledby="reviews-heading">
        <div className="section-head">
          <h2 id="reviews-heading">Reviews</h2>
        </div>
        <div className="reviews-body">
        <div className="reviews-side">
        {summary.count > 0 ? (
          <div className="rating-summary">
            <div className="rating-score">
              <b>{summary.average.toFixed(1)}</b>
              <span className="review-stars" aria-hidden="true">
                {starMarks(Math.round(summary.average))}
              </span>
              <span className="card-meta">
                {summary.count} {summary.count === 1 ? "review" : "reviews"}
              </span>
            </div>
            <ul>
              {summary.bars.map((bar) => (
                <li key={bar.stars}>
                  <span>{bar.stars}★</span>
                  <meter min={0} max={summary.count} value={bar.count} aria-label={`${bar.count} reviews with ${bar.stars} stars`} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        </div>
        <div className="reviews-main">
        <ReviewBox
          novel={{
            id: detail.novel.id,
            slug: detail.novel.slug,
            title: detail.novel.title,
            author: detail.novel.originAuthor.trim() || detail.novel.authorName,
            color: coverColor(detail.novel.slug),
          }}
          canReview={canReview}
          continueNumber={detail.continueNumber}
          startNumber={startNumber}
          mine={
            reviews.mine && {
              rating: reviews.mine.rating,
              body: reviews.mine.body,
              posted: reviewDate(reviews.mine.createdAt),
              hidden: reviews.mine.hidden,
            }
          }
        />
        {reviews.list.length === 0 ? (
          <StateCard
            icon="star"
            title="No reviews yet"
            text={canReview ? "Be the first to share what you think." : "Reviews from readers will show up here."}
          />
        ) : null}
        <div className="review-list">
          {reviews.list.map((review) => (
            <article key={review.id} className="review-card">
              <header>
                <div className="avatar" aria-hidden="true">
                  {authorInitials(review.readerName)}
                </div>
                <div>
                  <strong>{review.readerName}</strong>
                  <div className="card-meta">{reviewDate(review.createdAt)}</div>
                </div>
                <span className="review-stars" aria-label={`${review.rating} out of 5`}>
                  {starMarks(review.rating)}
                </span>
              </header>
              {review.body ? <p>{review.body}</p> : null}
              {review.mine ? null : (
                <details className="report">
                <summary>Report</summary>
                <form className="review-tools" action={reportReviewAction}>
                  <input type="hidden" name="reviewId" value={review.id} />
                  <input type="hidden" name="slug" value={detail.novel.slug} />
                  <label className="sr" htmlFor={`reason-${review.id}`}>
                    Report reason
                  </label>
                  <Dropdown
                    id={`reason-${review.id}`}
                    name="reason"
                    defaultValue={"spam"}
                    options={reviewReasons().map((reason) => ({ value: reason.id, label: reason.label }))}
                  />
                  <button className="btn2" type="submit">
                    Send report
                  </button>
                </form>
                </details>
              )}
            </article>
          ))}
        </div>
        </div>
        </div>
      </section>
      {related.length > 0 ? (
        <section className="more">
          <div className="section-head">
            <h2>More like this</h2>
            <Link href={`/genres/${detail.novel.genre}`}>View all</Link>
          </div>
          <div className="catalog more-row">
            {related.map((novel) => (
              <Link key={novel.id} className="card" href={`/novels/${novel.slug}`}>
                <Cover slug={novel.slug} title={novel.title} coverAt={novel.coverAt} kicker={genreLabel(genreList, novel.genre)} />
                <div>
                  <div className="card-title">{novel.title}</div>
                  <div className="card-meta">
                    <CreditLines originAuthor={novel.originAuthor} penName={novel.authorName} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
