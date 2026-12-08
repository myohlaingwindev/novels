import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { getChapterById, listChapters } from "@/services/novels/chapters";
import { getNovelById } from "@/services/novels/novels";
import { updateChapterAction } from "@/controllers/write";
import { ChapterForm } from "../../../chapter-form";

export default async function EditChapterPage({
  params,
}: {
  params: Promise<{ id: string; chapterId: string }>;
}) {
  const user = await requireUser();
  const { id, chapterId } = await params;
  const novelId = Number(id);
  const parsedChapterId = Number(chapterId);
  if (!Number.isInteger(novelId) || !Number.isInteger(parsedChapterId)) notFound();
  const novel = await getNovelById(await getDatabase(), novelId);
  const chapter = await getChapterById(await getDatabase(), parsedChapterId);
  if (!novel || !chapter || chapter.novelId !== novel.id) notFound();
  if (novel.ownerId !== user.id) forbidden();
  const chapters = await listChapters(await getDatabase(), novel.id);
  const index = chapters.findIndex((item) => item.id === chapter.id);
  const previous = chapters[index - 1];
  const next = chapters[index + 1];
  return (
    <main className="studio chapter-editor">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/write">My novels</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/write/${novel.id}`}>{novel.title}</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/write/${novel.id}/chapters`}>Chapters</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Edit chapter {chapter.number}</span>
      </nav>
      <ChapterForm
        key={chapter.id}
        action={updateChapterAction}
        novelId={novel.id}
        chapterId={chapter.id}
        heading={`Edit chapter ${chapter.number}`}
        number={chapter.number}
        title={chapter.title}
        body={chapter.body}
        titleMy={chapter.titleMy}
        bodyMy={chapter.bodyMy}
        hidden={chapter.hidden}
        updatedAt={chapter.updatedAt}
        previous={previous && { id: previous.id, number: previous.number }}
        next={next && { id: next.id, number: next.number }}
      />
    </main>
  );
}
