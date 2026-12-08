import Link from "next/link";
import { forbidden } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { authorInitials } from "@/services/reading/author";
import { coverColor } from "@/services/reading/cover";
import { reviewDate, reviewsForModeration, starMarks } from "@/services/reading/reviews";
import { Pager } from "../pager";
import { AdminShell } from "../shell";
import { DeleteReview } from "./delete-review";
import { ReviewFilters } from "./review-filters";
import { moderateReviewAction } from "@/controllers/admin/reviews";
import { StateCard } from "@/components/state-card";

export const metadata = { title: "Reviews – Novelle Admin" };

const pageSize = 10;

const tabs = [
  ["reported", "Reported"],
  ["all", "All reviews"],
  ["hidden", "Hidden"],
] as const;

type Tab = (typeof tabs)[number][0];

function emptyState(tab: Tab, filtered: boolean) {
  if (filtered) return <StateCard icon="search" title="No reviews match" text="Try a different word or rating." />;
  if (tab === "hidden") return <StateCard icon="check" title="No hidden reviews" text="Reviews you hide will show up here." />;
  if (tab === "all") return <StateCard icon="star" title="No reviews yet" text="Reviews from readers will show up here." />;
  return <StateCard icon="check" title="All caught up" text="There are no reported reviews right now." />;
}

function countNoun(tab: Tab, count: number) {
  const noun = count === 1 ? "review" : "reviews";
  if (tab === "hidden") return `hidden ${noun}`;
  if (tab === "reported") return `reported ${noun}`;
  return noun;
}

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; rating?: string; page?: string }>;
}) {
  const user = await requireUser();
  if (user.role !== "admin") forbidden();
  const query = await searchParams;
  const tab: Tab = tabs.some(([id]) => id === query.tab) ? (query.tab as Tab) : "reported";
  const q = query.q?.trim() ?? "";
  const rating = ["1", "2", "3", "4", "5"].includes(query.rating ?? "") ? (query.rating as string) : "";
  const reviews = await reviewsForModeration(await getDatabase(), { tab, q, rating: rating ? Number(rating) : null });
  const requested = Number(query.page);
  const pages = Math.max(1, Math.ceil(reviews.length / pageSize));
  const page = Number.isInteger(requested) ? Math.min(Math.max(requested, 1), pages) : 1;
  const filters: Record<string, string> = { tab };
  if (q) filters.q = q;
  if (rating) filters.rating = rating;
  // A decision returns to the same page of the same list.
  const back: Record<string, string> = { ...filters, page: String(page) };
  return (
    <AdminShell current="reviews">
      <div className="admin-head">
        <h1>Review moderation</h1>
        <p>Check reported reviews and keep the community friendly.</p>
      </div>
      <div className="tabs moderation-tabs" role="tablist" aria-label="Review status">
        {tabs.map(([id, label]) => (
          <Link key={id} href={`/admin/reviews?tab=${id}`} role="tab" aria-selected={tab === id}>
            {label}
          </Link>
        ))}
      </div>
      <ReviewFilters key={`${tab}-${q}-${rating}`} tab={tab} q={q} rating={rating} />
      {reviews.length === 0 ? (
        emptyState(tab, Boolean(q || rating))
      ) : (
        <div className="review-list">
          {reviews.slice((page - 1) * pageSize, page * pageSize).map((review) => (
            <article key={review.id} className="review-card moderation-card">
              <header>
                <span className="avatar" aria-hidden="true" style={{ background: coverColor(review.readerName) }}>
                  {authorInitials(review.readerName)}
                </span>
                <div className="moderation-who">
                  <strong>
                    {review.readerName} on {review.novelTitle}
                  </strong>
                  <div className="card-meta">
                    {reviewDate(review.createdAt)} ·{" "}
                    <span className="review-stars" role="img" aria-label={`Rating ${review.rating} out of 5`}>
                      {starMarks(review.rating)}
                    </span>
                  </div>
                </div>
                {review.reportCount > 0 ? (
                  <span className="pill pill-warn">
                    {review.reportCount} {review.reportCount === 1 ? "report" : "reports"}
                    {review.reasons.length > 0 ? ` · ${review.reasons.join(", ")}` : ""}
                  </span>
                ) : null}
              </header>
              {review.body ? <p>{review.body}</p> : null}
              <div className="review-actions">
                {(["keep", "hide"] as const)
                  // Keep clears reports, or brings a hidden review back. Hide has nothing to do on a hidden one.
                  .filter((decision) => (decision === "keep" ? tab === "hidden" || review.reportCount > 0 : tab !== "hidden"))
                  .map((decision) => (
                    <form key={decision} action={moderateReviewAction}>
                      <input type="hidden" name="reviewId" value={review.id} />
                      <input type="hidden" name="decision" value={decision} />
                      {Object.entries(back).map(([name, value]) => (
                        <input key={name} type="hidden" name={name} value={value} />
                      ))}
                      <button className="btn2" type="submit">
                        {decision === "hide" ? "Hide" : tab === "hidden" ? "Restore" : "Keep"}
                      </button>
                    </form>
                  ))}
                <DeleteReview reviewId={review.id} readerName={review.readerName} filters={back} />
              </div>
            </article>
          ))}
        </div>
      )}
      <Pager
        page={page}
        pageSize={pageSize}
        total={reviews.length}
        path="/admin/reviews"
        query={filters}
        noun={countNoun(tab, reviews.length)}
      />
    </AdminShell>
  );
}
