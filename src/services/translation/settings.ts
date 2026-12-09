import type { AppDb } from "@/db/client";

export const defaultModel = "gemini-3.5-flash-lite";
export const defaultBatchSize = 3;

export type TranslationSettings = { model: string; batchSize: number; pausedUntil: number };

export async function getTranslationSettings(db: AppDb): Promise<TranslationSettings> {
  const row = await db.translationSettings.findUnique({ where: { id: 1 } });
  return {
    model: row?.model ?? defaultModel,
    batchSize: row?.batchSize ?? defaultBatchSize,
    pausedUntil: Number(row?.pausedUntil ?? 0),
  };
}

export async function saveTranslationSettings(
  db: AppDb,
  input: { model: string; batchSize: number },
): Promise<{ ok: true } | { ok: false; error: "model" | "batch" }> {
  const model = input.model.trim();
  if (!/^[a-z0-9][a-z0-9._-]{1,80}$/.test(model)) return { ok: false, error: "model" };
  if (!Number.isInteger(input.batchSize) || input.batchSize < 1 || input.batchSize > 10) return { ok: false, error: "batch" };
  // Saving also lifts a pause, so a new model can be tried at once.
  await db.translationSettings.upsert({
    where: { id: 1 },
    update: { model, batchSize: input.batchSize, pausedUntil: 0 },
    create: { id: 1, model, batchSize: input.batchSize },
  });
  return { ok: true };
}

export async function setAutoTranslate(
  db: AppDb,
  novelId: number,
  on: boolean,
): Promise<{ ok: true } | { ok: false; error: "missing" }> {
  const novel = await db.novel.findUnique({ where: { id: novelId }, select: { id: true } });
  if (!novel) return { ok: false, error: "missing" };
  await db.novel.update({ where: { id: novelId }, data: { autoTranslate: on, ...(on ? { translateError: "" } : {}) } });
  return { ok: true };
}

export type TranslationRow = {
  id: number;
  title: string;
  enabled: boolean;
  translated: number;
  pending: number;
  total: number;
  ranAt: number | null;
  error: string;
};

// Every novel with how far its Burmese has got. A chapter is translated once it has Burmese text.
export async function translationOverview(db: AppDb): Promise<TranslationRow[]> {
  const novels = await db.novel.findMany({
    orderBy: { id: "desc" },
    select: { id: true, title: true, titleMy: true, autoTranslate: true, translateRanAt: true, translateError: true },
  });
  const rows: TranslationRow[] = [];
  for (const novel of novels) {
    const total = await db.chapter.count({ where: { novelId: novel.id } });
    const pending = await db.chapter.count({ where: { novelId: novel.id, body: { not: "" }, bodyMy: "" } });
    rows.push({
      id: Number(novel.id),
      title: novel.title || novel.titleMy,
      enabled: novel.autoTranslate,
      translated: total - pending,
      pending,
      total,
      ranAt: novel.translateRanAt === null ? null : Number(novel.translateRanAt),
      error: novel.translateError,
    });
  }
  return rows;
}
