import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { listChapters } from "@/services/novels/chapters";
import { getNovelById } from "@/services/novels/novels";
import { createChapterAction } from "@/controllers/write";
import { ChapterForm } from "../../../chapter-form";

export default async function NewChapterPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const novelId = Number((await params).id);
  if (!Number.isInteger(novelId)) notFound();
  const novel = await getNovelById(await getDatabase(), novelId);
  if (!novel) notFound();
  if (novel.ownerId !== user.id) forbidden();
  const chapters = await listChapters(await getDatabase(), novel.id);
  return (
    <main className="studio chapter-editor">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/write">My novels</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/write/${novel.id}`}>{novel.title}</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/write/${novel.id}/chapters`}>Chapters</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">New chapter</span>
      </nav>
      <ChapterForm
        action={createChapterAction}
        novelId={novel.id}
        heading="New chapter"
        nextNumber={(chapters.at(-1)?.number ?? 0) + 1}
        title=""
        body=""
        titleMy=""
        bodyMy=""
        hidden
      />
    </main>
  );
}
