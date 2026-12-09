import type { AppDb } from "@/db/client";
import type { Role } from "@/types/auth";
import { canWrite } from "@/services/auth/access";
import type { ReplaceMatches, ReplaceResult } from "@/types/chapter";

type Actor = { id: number; role: Role };

const maxFind = 200;
const sampleLimit = 10;

// The work is done in SQL so a novel with thousands of chapters is never loaded into memory.
// instr() and replace() match exactly, including upper and lower case.

async function check(db: AppDb, actor: Actor, novelId: number, find: string) {
  if (!canWrite(actor.role)) return "forbidden" as const;
  const novel = await db.novel.findUnique({ where: { id: novelId }, select: { ownerId: true } });
  if (!novel) return "missing" as const;
  if (Number(novel.ownerId) !== actor.id) return "forbidden" as const;
  if (!find.trim() || find.length > maxFind) return "find" as const;
  return null;
}

export async function findInChapters(
  db: AppDb,
  actor: Actor,
  novelId: number,
  find: string,
): Promise<ReplaceMatches> {
  const error = await check(db, actor, novelId, find);
  if (error) return { ok: false, error };
  const totals = await db.$queryRaw<{ chapters: number | bigint; matches: number | bigint | null }[]>`
    SELECT COUNT(*) AS chapters,
      SUM((length(title_my) - length(replace(title_my, ${find}, ''))
        + length(body_my) - length(replace(body_my, ${find}, ''))) / length(${find})) AS matches
    FROM chapters
    WHERE novel_id = ${novelId} AND (instr(title_my, ${find}) > 0 OR instr(body_my, ${find}) > 0)`;
  const samples = await db.$queryRaw<{ number: number | bigint; sample: string }[]>`
    SELECT number,
      CASE WHEN instr(body_my, ${find}) > 0
        THEN substr(body_my, max(1, instr(body_my, ${find}) - 30), length(${find}) + 60)
        ELSE title_my END AS sample
    FROM chapters
    WHERE novel_id = ${novelId} AND (instr(title_my, ${find}) > 0 OR instr(body_my, ${find}) > 0)
    ORDER BY number
    LIMIT ${sampleLimit}`;
  return {
    ok: true,
    chapters: Number(totals[0]?.chapters ?? 0),
    matches: Number(totals[0]?.matches ?? 0),
    samples: samples.map((row) => ({ number: Number(row.number), text: row.sample })),
  };
}

export async function replaceInChapters(
  db: AppDb,
  actor: Actor,
  novelId: number,
  find: string,
  replacement: string,
): Promise<ReplaceResult> {
  const error = await check(db, actor, novelId, find);
  if (error) return { ok: false, error };
  const before = await findInChapters(db, actor, novelId, find);
  if (!before.ok) return before;
  // A published chapter must keep some Burmese text, so one that would be emptied is left alone.
  const changed = await db.$executeRaw`
    UPDATE chapters
    SET title_my = replace(title_my, ${find}, ${replacement}),
      body_my = replace(body_my, ${find}, ${replacement}),
      updated_at = ${Date.now()}
    WHERE novel_id = ${novelId}
      AND (instr(title_my, ${find}) > 0 OR instr(body_my, ${find}) > 0)
      AND (hidden OR trim(replace(body_my, ${find}, ${replacement}), char(9, 10, 13, 32)) <> '')`;
  return { ok: true, chapters: changed, skipped: before.chapters - changed };
}
