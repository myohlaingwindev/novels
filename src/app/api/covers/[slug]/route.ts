import { getDatabase } from "@/db/client";
import { currentUser } from "@/services/auth/current";
import { getNovelCover } from "@/services/novels/cover";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const cover = await getNovelCover(await getDatabase(), (await params).slug);
  if (!cover) return new Response("Not found", { status: 404 });
  // A draft's cover is only for its owner, so the picture never leaks before publishing.
  if (cover.hidden) {
    const user = await currentUser();
    if (!user || (user.id !== cover.ownerId && user.role !== "admin")) return new Response("Not found", { status: 404 });
  }
  return new Response(cover.bytes as BodyInit, {
    headers: {
      "content-type": cover.type,
      "x-content-type-options": "nosniff",
      // The address carries the upload time, so a new image gets a new address.
      "cache-control": cover.hidden ? "private, max-age=0, must-revalidate" : "public, max-age=31536000, immutable",
    },
  });
}
