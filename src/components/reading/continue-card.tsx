import Link from "next/link";
import { Cover } from "@/components/reading/cover-card";
import { readingPercent } from "@/services/reading/progress";

export function ContinueCard({
  novel,
  actionLabel = "Resume reading",
}: {
  novel: {
    slug: string;
    title: string;
    authorName: string;
    coverAt?: number | null;
    originAuthor: string;
    continueNumber: number;
    continuePosition: number;
    chapterCount: number;
  };
  actionLabel?: React.ReactNode;
}) {
  const percent = readingPercent(novel.continuePosition, novel.chapterCount);
  return (
    <div className="continue-card">
      <div className="continue-cover">
        <Cover slug={novel.slug} title={novel.title} coverAt={novel.coverAt} size="small" />
      </div>
      <div className="continue-copy">
        <div className="continue-title">{novel.title}</div>
        <div className="continue-meta">
          <span className="continue-author">{novel.originAuthor.trim() || novel.authorName} · </span>
          Chapter {novel.continuePosition} of {novel.chapterCount}
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Reading progress"
        >
          <div style={{ width: `${percent}%` }} />
        </div>
      </div>
      <Link className="btn" href={`/novels/${novel.slug}/chapters/${novel.continueNumber}`}>
        {actionLabel}
      </Link>
    </div>
  );
}
