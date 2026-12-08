import type { AppDb } from "@/db/client";

const weekMs = 7 * 24 * 60 * 60 * 1000;

// Readers who opened a chapter of each novel in the last seven days. `progress` holds one
// row per reader and novel, so counting rows counts readers.
export async function weeklyReaders(db: AppDb, now = Date.now()): Promise<Map<number, number>> {
  const rows = await db.progress.groupBy({
    by: ["novelId"],
    where: { updatedAt: { gte: now - weekMs } },
    _count: { _all: true },
  });
  return new Map(rows.map((row) => [Number(row.novelId), row._count._all]));
}
