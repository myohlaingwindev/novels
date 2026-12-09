import type { AppDb } from "@/db/client";
import { forget, libraryCatalogKey } from "@/db/memory-cache";
import type { Role } from "@/types/auth";
import { canWrite } from "@/services/auth/access";
import type { Chapter, ChapterInput } from "@/types/chapter";

export type { Chapter, ChapterInput } from "@/types/chapter";

type Actor = { id: number; role: Role };

function toChapter(row: {
  id: bigint;
  novelId: bigint;
  number: number;
  title: string;
  body: string;
  titleMy: string;
  bodyMy: string;
  hidden: boolean;
  createdAt: bigint;
  updatedAt: bigint;
}): Chapter {
  return {
    id: Number(row.id),
    novelId: Number(row.novelId),
    number: row.number,
    title: row.title,
    body: row.body,
    titleMy: row.titleMy,
    bodyMy: row.bodyMy,
    hidden: row.hidden,
    createdAt: Number(row.createdAt),
    updatedAt: Number(row.updatedAt),
  };
}

async function ownNovel(db: AppDb, actor: Actor, novelId: number) {
  if (!canWrite(actor.role)) return { ok: false as const, error: "forbidden" as const };
  const novel = await db.novel.findUnique({ where: { id: novelId } });
  if (!novel) return { ok: false as const, error: "missing" as const };
  if (Number(novel.ownerId) !== actor.id) return { ok: false as const, error: "forbidden" as const };
  return { ok: true as const, novel };
}

export async function listChapters(db: AppDb, novelId: number): Promise<Chapter[]> {
  const rows = await db.chapter.findMany({ where: { novelId }, orderBy: { number: "asc" } });
  return rows.map((row) => toChapter(row));
}

export async function getChapterById(db: AppDb, chapterId: number): Promise<Chapter | null> {
  const row = await db.chapter.findUnique({ where: { id: chapterId } });
  return row ? toChapter(row) : null;
}

export async function getChapterByNumber(db: AppDb, novelId: number, number: number): Promise<Chapter | null> {
  const row = await db.chapter.findUnique({ where: { novelId_number: { novelId, number } } });
  return row ? toChapter(row) : null;
}

async function numberIsFree(db: AppDb, novelId: number, number: number, chapterId?: number) {
  if (!Number.isInteger(number) || number < 1) return false;
  const row = await db.chapter.findUnique({ where: { novelId_number: { novelId, number } }, select: { id: true } });
  return !row || Number(row.id) === chapterId;
}

export async function createChapter(
  db: AppDb,
  actor: Actor,
  novelId: number,
  input: ChapterInput,
): Promise<
  { ok: true; chapter: Chapter } | { ok: false; error: "forbidden" | "missing" | "burmeseBody" | "number" }
> {
  const owned = await ownNovel(db, actor, novelId);
  if (!owned.ok) return owned;
  const title = input.title.trim();
  const titleMy = input.titleMy.trim();
  if (input.hidden === false && input.bodyMy.trim().length === 0 && input.body.trim().length === 0) return { ok: false, error: "burmeseBody" };
  if (input.number !== undefined && !(await numberIsFree(db, novelId, input.number))) {
    return { ok: false, error: "number" };
  }
  const highest = await db.chapter.aggregate({ where: { novelId }, _max: { number: true } });
  const now = Date.now();
  const row = await db.chapter.create({
    data: {
      novelId,
      number: input.number ?? (highest._max.number ?? 0) + 1,
      title,
      body: input.body,
      titleMy,
      bodyMy: input.bodyMy,
      hidden: input.hidden,
      createdAt: now,
      updatedAt: now,
    },
  });
  forget(libraryCatalogKey);
  return { ok: true, chapter: toChapter(row) };
}

export async function updateChapter(
  db: AppDb,
  actor: Actor,
  chapterId: number,
  input: ChapterInput,
): Promise<
  { ok: true; chapter: Chapter } | { ok: false; error: "forbidden" | "missing" | "burmeseBody" | "number" }
> {
  const current = await getChapterById(db, chapterId);
  if (!current) return { ok: false, error: "missing" };
  const owned = await ownNovel(db, actor, current.novelId);
  if (!owned.ok) return owned;
  const title = input.title.trim();
  const titleMy = input.titleMy.trim();
  if (input.hidden === false && input.bodyMy.trim().length === 0 && input.body.trim().length === 0) return { ok: false, error: "burmeseBody" };
  const number = input.number ?? current.number;
  if (number !== current.number && !(await numberIsFree(db, current.novelId, number, chapterId))) {
    return { ok: false, error: "number" };
  }
  const row = await db.chapter.update({
    where: { id: chapterId },
    data: { number, title, body: input.body, titleMy, bodyMy: input.bodyMy, hidden: input.hidden, updatedAt: Date.now() },
  });
  forget(libraryCatalogKey);
  return { ok: true, chapter: toChapter(row) };
}

// Swaps the numbers of a chapter and its neighbour. The first and last chapters stay where they are.
export async function moveChapter(
  db: AppDb,
  actor: Actor,
  chapterId: number,
  direction: "up" | "down",
): Promise<{ ok: true } | { ok: false; error: "forbidden" | "missing" }> {
  const current = await getChapterById(db, chapterId);
  if (!current) return { ok: false, error: "missing" };
  const owned = await ownNovel(db, actor, current.novelId);
  if (!owned.ok) return owned;
  const neighbour = await db.chapter.findFirst({
    where: { novelId: current.novelId, number: direction === "up" ? { lt: current.number } : { gt: current.number } },
    orderBy: { number: direction === "up" ? "desc" : "asc" },
    select: { id: true, number: true },
  });
  if (!neighbour) return { ok: true };
  // Numbers are unique per novel, so one chapter steps out of the way first.
  await db.$transaction([
    db.chapter.update({ where: { id: current.id }, data: { number: -current.number } }),
    db.chapter.update({ where: { id: neighbour.id }, data: { number: current.number } }),
    db.chapter.update({ where: { id: current.id }, data: { number: neighbour.number } }),
  ]);
  forget(libraryCatalogKey);
  return { ok: true };
}

// A chapter with no text in either language cannot be published; it stays a draft and is counted in `skipped`.
export async function setChaptersHidden(
  db: AppDb,
  actor: Actor,
  novelId: number,
  chapterIds: number[],
  hidden: boolean,
): Promise<{ ok: true; skipped: number } | { ok: false; error: "forbidden" | "missing" }> {
  const owned = await ownNovel(db, actor, novelId);
  if (!owned.ok) return owned;
  // D1 allows about 100 values in one query, so a large selection goes in groups.
  let skipped = 0;
  for (const ids of groups(chapterIds)) {
    const where = { novelId, id: { in: ids } };
    const present = await db.chapter.count({ where });
    const changed = await db.chapter.updateMany({
      where: hidden ? where : { ...where, OR: [{ bodyMy: { not: "" } }, { body: { not: "" } }] },
      data: { hidden, updatedAt: Date.now() },
    });
    skipped += present - changed.count;
  }
  forget(libraryCatalogKey);
  return { ok: true, skipped };
}

function groups(ids: number[], size = 90): number[][] {
  const result: number[][] = [];
  for (let start = 0; start < ids.length; start += size) result.push(ids.slice(start, start + size));
  return result;
}

export async function deleteChapters(
  db: AppDb,
  actor: Actor,
  novelId: number,
  chapterIds: number[],
): Promise<{ ok: true } | { ok: false; error: "forbidden" | "missing" }> {
  const owned = await ownNovel(db, actor, novelId);
  if (!owned.ok) return owned;
  for (const ids of groups(chapterIds)) await db.chapter.deleteMany({ where: { novelId, id: { in: ids } } });
  forget(libraryCatalogKey);
  return { ok: true };
}

export async function deleteChapter(
  db: AppDb,
  actor: Actor,
  chapterId: number,
): Promise<{ ok: true } | { ok: false; error: "forbidden" | "missing" }> {
  const current = await getChapterById(db, chapterId);
  if (!current) return { ok: false, error: "missing" };
  const owned = await ownNovel(db, actor, current.novelId);
  if (!owned.ok) return owned;
  await db.chapter.delete({ where: { id: chapterId } });
  forget(libraryCatalogKey);
  return { ok: true };
}
