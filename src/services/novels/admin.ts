import type { AppDb } from "@/db/client";
import { forget, libraryCatalogKey } from "@/db/memory-cache";
import type { AdminNovel, AdminNovelStatus } from "@/types/admin";
import type { Role } from "@/types/auth";
import { displayAuthor } from "@/services/reading/author";

type Actor = { role: Role };

function statusOf(novel: { hidden: boolean; blocked: boolean }): AdminNovelStatus {
  if (novel.blocked) return "unpublished";
  return novel.hidden ? "draft" : "published";
}

export async function listNovelsForAdmin(db: AppDb): Promise<AdminNovel[]> {
  const rows = await db.novel.findMany({
    select: {
      id: true,
      slug: true,
      title: true,
      titleMy: true,
      genre: true,
      originAuthor: true,
      hidden: true,
      blocked: true,
      updatedAt: true,
      owner: { select: { name: true, email: true } },
      genreLinks: { select: { slug: true }, orderBy: { position: "asc" } },
      _count: { select: { chapters: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
  return rows.map((row) => ({
    id: Number(row.id),
    slug: row.slug,
    title: row.title || row.titleMy,
    author: row.originAuthor.trim() || displayAuthor(row.owner),
    genres: row.genreLinks.length > 0 ? row.genreLinks.map((link) => link.slug) : [row.genre],
    status: statusOf(row),
    chapters: row._count.chapters,
    updatedAt: Number(row.updatedAt),
  }));
}

// Blocking hides the novel and stops its author publishing it again. Unblocking puts it back in
// the library, or leaves it as a draft if it no longer has a Burmese title. A novel that was
// never blocked is left alone, so an admin cannot publish an author's draft.
export async function setNovelBlocked(
  db: AppDb,
  actor: Actor,
  novelId: number,
  blocked: boolean,
): Promise<{ ok: true } | { ok: false; error: "forbidden" | "missing" }> {
  if (actor.role !== "admin") return { ok: false, error: "forbidden" };
  const current = await db.novel.findUnique({ where: { id: novelId }, select: { blocked: true, title: true, titleMy: true } });
  if (!current) return { ok: false, error: "missing" };
  if (!blocked && !current.blocked) return { ok: true };
  await db.novel.update({
    where: { id: novelId },
    data: { blocked, hidden: blocked || (current.titleMy.trim() === "" && current.title.trim() === "") },
  });
  forget(libraryCatalogKey);
  return { ok: true };
}
