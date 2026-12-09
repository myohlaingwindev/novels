import type { AppDb } from "@/db/client";
import { forget, libraryCatalogKey } from "@/db/memory-cache";
import type { Role } from "@/types/auth";
import { canWrite } from "@/services/auth/access";

type Actor = { id: number; role: Role };

export const maxCoverBytes = 400 * 1024;

// SVG is left out on purpose: it can carry scripts.
export function imageType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  const at = (index: number) => bytes[index];
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return "image/jpeg";
  if (at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47) return "image/png";
  const text = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes.length > 12 && text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
  return null;
}

async function ownedNovel(db: AppDb, actor: Actor, novelId: number) {
  if (!canWrite(actor.role)) return { ok: false as const, error: "forbidden" as const };
  const novel = await db.novel.findUnique({ where: { id: novelId }, select: { ownerId: true } });
  if (!novel) return { ok: false as const, error: "missing" as const };
  if (Number(novel.ownerId) !== actor.id) return { ok: false as const, error: "forbidden" as const };
  return { ok: true as const };
}

export async function setNovelCover(
  db: AppDb,
  actor: Actor,
  novelId: number,
  bytes: Uint8Array,
): Promise<{ ok: true } | { ok: false; error: "forbidden" | "missing" | "type" | "size" }> {
  const owned = await ownedNovel(db, actor, novelId);
  if (!owned.ok) return owned;
  if (bytes.length === 0 || bytes.length > maxCoverBytes) return { ok: false, error: "size" };
  const type = imageType(bytes);
  if (!type) return { ok: false, error: "type" };
  const data = Buffer.from(bytes).toString("base64");
  await db.novelCover.upsert({
    where: { novelId },
    create: { novelId, type, data },
    update: { type, data },
  });
  await db.novel.update({ where: { id: novelId }, data: { coverAt: Date.now() } });
  forget(libraryCatalogKey);
  return { ok: true };
}

export async function removeNovelCover(
  db: AppDb,
  actor: Actor,
  novelId: number,
): Promise<{ ok: true } | { ok: false; error: "forbidden" | "missing" }> {
  const owned = await ownedNovel(db, actor, novelId);
  if (!owned.ok) return owned;
  await db.novelCover.deleteMany({ where: { novelId } });
  await db.novel.update({ where: { id: novelId }, data: { coverAt: null } });
  forget(libraryCatalogKey);
  return { ok: true };
}

export async function getNovelCover(db: AppDb, slug: string) {
  const novel = await db.novel.findUnique({
    where: { slug },
    select: { hidden: true, ownerId: true, cover: { select: { type: true, data: true } } },
  });
  if (!novel?.cover) return null;
  return {
    type: novel.cover.type,
    bytes: new Uint8Array(Buffer.from(novel.cover.data, "base64")),
    hidden: novel.hidden,
    ownerId: Number(novel.ownerId),
  };
}
