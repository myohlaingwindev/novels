import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { ChapterView } from "@/components/reading/chapter-view";
import { ReaderChrome } from "@/components/reading/reader-prefs";
import { openChapter } from "@/services/reading/reading";

export default async function ChapterPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; number: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const user = await requireUser();
  const { slug, number } = await params;
  const parsed = Number(number);
  if (!Number.isInteger(parsed) || parsed < 1) notFound();
  const { lang } = await searchParams;
  const opened = await openChapter(await getDatabase(), user.id, slug, parsed, lang === "en" ? "en" : lang === "my" ? "my" : null);
  if (!opened.ok) notFound();
  return (
    <ReaderChrome
      novelTitle={opened.novel.title}
      novelSlug={opened.novel.slug}
      chapterPosition={opened.chapterPosition}
      chapterCount={opened.chapterCount}
    >
      {opened.chapter.languages.my && opened.chapter.languages.en ? (
        <nav className="lang-switch" aria-label="Chapter language">
          <Link
            href={`/novels/${opened.novel.slug}/chapters/${parsed}?lang=my`}
            aria-current={opened.chapter.language === "my" ? "true" : undefined}
            replace
          >
            မြန်မာ
          </Link>
          <Link
            href={`/novels/${opened.novel.slug}/chapters/${parsed}?lang=en`}
            aria-current={opened.chapter.language === "en" ? "true" : undefined}
            replace
          >
            English
          </Link>
        </nav>
      ) : null}
      <ChapterView
        language={opened.chapter.language}
        title={opened.chapter.title}
        body={opened.chapter.body}
        novelSlug={opened.novel.slug}
        prevNumber={opened.prevNumber}
        nextNumber={opened.nextNumber}
      />
      <p className="chapter-foot">
        Chapter {opened.chapterPosition} of {opened.chapterCount} ·{" "}
        <Link href={`/novels/${opened.novel.slug}`}>Back to novel page</Link>
      </p>
    </ReaderChrome>
  );
}
