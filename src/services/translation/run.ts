import type { AppDb } from "@/db/client";
import { forget, libraryCatalogKey } from "@/db/memory-cache";
import { translateBatch } from "@/services/translation/gemini";
import { getTranslationSettings } from "@/services/translation/settings";

const lockMs = 14 * 60 * 1000;
const pauseMs = 60 * 60 * 1000;

export type RunSummary =
  | { status: "paused" | "busy" | "idle" }
  | { status: "done"; translated: number; novels: number };

// One scheduled run: for every novel switched on, translates the next chapters that have only English.
// Chapters are never published or hidden here; they keep the state they had.
export async function runAutoTranslate(
  db: AppDb,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
  now: () => number = Date.now,
): Promise<RunSummary> {
  const settings = await getTranslationSettings(db);
  if (settings.pausedUntil > now()) return { status: "paused" };
  const novels = await db.novel.findMany({
    where: { autoTranslate: true },
    orderBy: { id: "asc" },
    select: { id: true },
  });
  if (novels.length === 0) return { status: "idle" };

  // Only one run at a time: the lock is taken by a single update that only succeeds when it is free.
  await db.translationSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  const taken = await db.translationSettings.updateMany({
    where: { id: 1, lockUntil: { lte: now() } },
    data: { lockUntil: now() + lockMs },
  });
  if (taken.count === 0) return { status: "busy" };

  let translated = 0;
  try {
    for (const novel of novels) {
      const novelId = Number(novel.id);
      const result = await translateNext(db, novelId, settings, apiKey, fetchImpl);
      translated += result.translated;
      await db.novel.update({
        where: { id: novelId },
        data: { translateRanAt: now(), translateError: result.error },
      });
      // 429 means the day's quota is used up, so every other novel would fail the same way.
      if (result.status === 429) {
        await db.translationSettings.update({ where: { id: 1 }, data: { pausedUntil: now() + pauseMs } });
        break;
      }
    }
  } finally {
    await db.translationSettings.update({ where: { id: 1 }, data: { lockUntil: 0 } });
  }
  if (translated > 0) forget(libraryCatalogKey);
  return { status: "done", translated, novels: novels.length };
}

async function translateNext(
  db: AppDb,
  novelId: number,
  settings: { model: string; batchSize: number },
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<{ translated: number; error: string; status?: number }> {
  const pending = await db.chapter.findMany({
    where: { novelId, body: { not: "" }, bodyMy: "" },
    orderBy: { number: "asc" },
    take: settings.batchSize,
    select: { id: true, title: true, body: true },
  });
  if (pending.length === 0) return { translated: 0, error: "" };
  const terms = await db.glossaryTerm.findMany({ where: { novelId }, select: { source: true, burmese: true } });
  const glossary = terms.map((term) => ({ source: term.source, burmese: term.burmese }));

  let result = await translateBatch(
    { model: settings.model, chapters: pending, glossary, apiKey },
    fetchImpl,
  );
  // A batch with no complete chapter is tried again with the first chapter alone, so one long chapter cannot block the rest.
  if (!result.ok && result.status === undefined && pending.length > 1) {
    result = await translateBatch({ model: settings.model, chapters: pending.slice(0, 1), glossary, apiKey }, fetchImpl);
  }
  if (!result.ok) return { translated: 0, error: result.error, status: result.status };
  for (const [index, translation] of result.translations.entries()) {
    await db.chapter.update({
      where: { id: pending[index].id },
      data: { titleMy: translation.titleMy, bodyMy: translation.bodyMy, updatedAt: Date.now() },
    });
  }
  const short = result.translations.length < pending.length;
  return {
    translated: result.translations.length,
    error: short ? `Only ${result.translations.length} of ${pending.length} chapters came back complete. The rest will be tried next run.` : "",
  };
}
