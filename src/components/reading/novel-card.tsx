import Link from "next/link";
import { Cover } from "@/components/reading/cover-card";
import { CreditLines } from "@/components/reading/credit-lines";

export function NovelCard({
  novel,
  kicker,
  promo = false,
  rating,
  showChapters = true,
}: {
  novel: { slug: string; title: string; originAuthor: string; authorName: string; chapterCount: number; coverAt?: number | null };
  kicker: string;
  promo?: boolean;
  rating?: { average: number; reviewCount: number };
  showChapters?: boolean;
}) {
  return (
    <Link className="card" href={`/novels/${novel.slug}`}>
      <Cover slug={novel.slug} title={novel.title} coverAt={novel.coverAt} kicker={kicker} promo={promo} />
      <div>
        <div className="card-title">{novel.title}</div>
        <div className="card-meta">
          <CreditLines originAuthor={novel.originAuthor} penName={novel.authorName} />
        </div>
        {showChapters ? (
          <div className="card-chapters">
            {rating && rating.reviewCount > 0 ? `★ ${rating.average.toFixed(1)} · ` : null}
            {novel.chapterCount} {novel.chapterCount === 1 ? "chapter" : "chapters"}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
