import { coverColor } from "@/services/reading/cover";
import { CreditLines } from "@/components/reading/credit-lines";

export function Cover({
  slug,
  title,
  coverAt = null,
  kicker,
  credit,
  promo = false,
  size = "full",
}: {
  slug: string;
  title: string;
  coverAt?: number | null;
  kicker?: string;
  credit?: { originAuthor: string; authorName: string };
  promo?: boolean;
  size?: "full" | "small";
}) {
  if (coverAt) {
    return (
      <div className={size === "small" ? "cover cover-small cover-image" : "cover cover-image"} style={{ background: coverColor(slug) }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/covers/${encodeURIComponent(slug)}?v=${coverAt}`} alt={title} loading="lazy" />
        {promo ? <span className="promo-badge">Promo</span> : null}
      </div>
    );
  }
  return (
    <div className={size === "small" ? "cover cover-small" : "cover"} style={{ background: coverColor(slug) }}>
      {promo ? <span className="promo-badge">Promo</span> : null}
      {kicker ? <span className="cover-kicker">{kicker}</span> : null}
      <span className="cover-title">{title}</span>
      {credit ? (
        <div className="cover-by">
          <CreditLines originAuthor={credit.originAuthor} penName={credit.authorName} />
        </div>
      ) : null}
    </div>
  );
}
