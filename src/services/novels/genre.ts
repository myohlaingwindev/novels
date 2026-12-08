import type { AppDb } from "@/db/client";
import { forget, genreListKey, readCacheTtlMs, remember } from "@/db/memory-cache";
import type { Role } from "@/types/auth";
import { canWrite } from "@/services/auth/access";
import { normalizeSlug } from "@/services/novels/slug";
import type { GenreRecord } from "@/types/genre";

export type { GenreRecord } from "@/types/genre";

type Actor = { id: number; role: Role };

const defaults = [
  { slug: "xianxia", label: "Xianxia", labelMy: "ရှန်းရှား", description: "Cultivation, immortals and the long road to the heavens." },
  { slug: "wuxia", label: "Wuxia", labelMy: "ဝူရှား", description: "Martial artists, sworn oaths and the code of the rivers and lakes." },
  { slug: "english", label: "English fiction", labelMy: "အင်္ဂလိပ်ဝတ္ထု", description: "Stories translated from English." },
];

function toGenre(row: Omit<GenreRecord, "id"> & { id: bigint }): GenreRecord {
  return {
    id: Number(row.id),
    slug: row.slug,
    label: row.label,
    labelMy: row.labelMy,
    position: row.position,
    description: row.description,
    parentSlug: row.parentSlug,
  };
}

// A parent must exist and be top-level itself, so the tree stays one level deep.
async function validParent(db: AppDb, parentSlug: string, slug: string): Promise<boolean> {
  if (!parentSlug) return true;
  if (parentSlug === slug) return false;
  const parent = await db.genre.findUnique({ where: { slug: parentSlug } });
  return parent !== null && parent.parentSlug === "";
}

export { familySlugs, genreLabel, genreLabels, genreTree } from "@/services/novels/genre-label";

export async function ensureDefaultGenres(db: AppDb) {
  for (const genre of defaults) {
    await db.genre.upsert({ where: { slug: genre.slug }, update: {}, create: genre });
  }
}

export async function listGenres(db: AppDb): Promise<GenreRecord[]> {
  return remember(genreListKey, readCacheTtlMs, async () => {
    const rows = await db.genre.findMany({ orderBy: [{ position: "asc" }, { label: "asc" }, { id: "asc" }] });
    return rows.map(toGenre);
  });
}

export async function genreExists(db: AppDb, slug: string): Promise<boolean> {
  if (!slug) return false;
  return (await listGenres(db)).some((genre) => genre.slug === slug);
}

export async function addGenre(
  db: AppDb,
  actor: Actor,
  input: { label: string; labelMy: string; slug?: string; description?: string; parentSlug?: string },
): Promise<{ ok: true; genre: GenreRecord } | { ok: false; error: "forbidden" | "label" | "duplicate" | "parent" }> {
  if (!canWrite(actor.role)) return { ok: false, error: "forbidden" };
  const label = input.label.trim();
  const labelMy = input.labelMy.trim();
  const slug = input.slug?.trim() ? normalizeSlug(input.slug) : normalizeSlug(label);
  if (!label || !labelMy || !slug) return { ok: false, error: "label" };
  if (await db.genre.findUnique({ where: { slug } })) return { ok: false, error: "duplicate" };
  const parentSlug = input.parentSlug?.trim() ?? "";
  if (!(await validParent(db, parentSlug, slug))) return { ok: false, error: "parent" };
  const highest = await db.genre.aggregate({ _max: { position: true } });
  const position = (highest._max.position ?? -1) + 1;
  const description = input.description?.trim() ?? "";
  const row = await db.genre.create({ data: { slug, label, labelMy, position, description, parentSlug } });
  forget(genreListKey);
  return { ok: true, genre: toGenre(row) };
}

export async function updateGenre(
  db: AppDb,
  actor: Actor,
  genreId: number,
  input: { label: string; labelMy: string; description?: string; parentSlug?: string },
): Promise<{ ok: true; genre: GenreRecord } | { ok: false; error: "forbidden" | "missing" | "label" | "parent" }> {
  if (!canWrite(actor.role)) return { ok: false, error: "forbidden" };
  const current = await db.genre.findUnique({ where: { id: genreId } });
  if (!current) return { ok: false, error: "missing" };
  const label = input.label.trim();
  const labelMy = input.labelMy.trim();
  if (!label || !labelMy) return { ok: false, error: "label" };
  const description = input.description?.trim() ?? current.description;
  const parentSlug = input.parentSlug?.trim() ?? current.parentSlug;
  if (parentSlug !== current.parentSlug) {
    // A genre that has sub-genres cannot become one.
    if (parentSlug && (await db.genre.count({ where: { parentSlug: current.slug } })) > 0) {
      return { ok: false, error: "parent" };
    }
    if (!(await validParent(db, parentSlug, current.slug))) return { ok: false, error: "parent" };
  }
  const row = await db.genre.update({ where: { id: genreId }, data: { label, labelMy, description, parentSlug } });
  forget(genreListKey);
  return { ok: true, genre: toGenre(row) };
}

export async function deleteGenre(
  db: AppDb,
  actor: Actor,
  genreId: number,
): Promise<{ ok: true } | { ok: false; error: "forbidden" | "missing" | "used" | "children" }> {
  if (!canWrite(actor.role)) return { ok: false, error: "forbidden" };
  const current = await db.genre.findUnique({ where: { id: genreId } });
  if (!current) return { ok: false, error: "missing" };
  const used = await db.novel.count({
    where: { OR: [{ genre: current.slug }, { genreLinks: { some: { slug: current.slug } } }] },
  });
  if (used > 0) return { ok: false, error: "used" };
  if ((await db.genre.count({ where: { parentSlug: current.slug } })) > 0) return { ok: false, error: "children" };
  await db.genre.delete({ where: { id: genreId } });
  forget(genreListKey);
  return { ok: true };
}

export async function moveGenre(
  db: AppDb,
  actor: Actor,
  genreId: number,
  direction: "up" | "down",
): Promise<{ ok: true } | { ok: false; error: "forbidden" | "missing" }> {
  if (actor.role !== "admin") return { ok: false, error: "forbidden" };
  const rows = await db.genre.findMany({ orderBy: [{ position: "asc" }, { label: "asc" }, { id: "asc" }] });
  const index = rows.findIndex((row) => Number(row.id) === genreId);
  if (index < 0) return { ok: false, error: "missing" };
  // Genres move among their siblings: top-level ones, or one parent's sub-genres.
  const siblings = rows.filter((row) => row.parentSlug === rows[index]?.parentSlug);
  const place = siblings.findIndex((row) => Number(row.id) === genreId);
  const neighbour = siblings[direction === "up" ? place - 1 : place + 1];
  if (!neighbour) return { ok: true };
  const swap = rows.indexOf(neighbour);
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row) continue;
    const position = i === index ? swap : i === swap ? index : i;
    if (row.position !== position) await db.genre.update({ where: { id: row.id }, data: { position } });
  }
  forget(genreListKey);
  return { ok: true };
}
