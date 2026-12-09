import { describe, expect, test } from "vitest";
import { setAdminByEmail, signUp } from "@/services/auth/users";
import { createChapter, listChapters } from "@/services/novels/chapters";
import { createNovel } from "@/services/novels/novels";
import { findInChapters, replaceInChapters } from "@/services/novels/replace";
import { chapterInput, novelInput, testDb } from "./helpers";

async function writer() {
  const db = await testDb();
  const signed = await signUp(db, { email: "owner@example.com", password: "password1" });
  if (!signed.ok) throw new Error(signed.error);
  await setAdminByEmail(db, signed.user.email);
  const actor = { ...signed.user, role: "admin" as const };
  const novel = await createNovel(db, actor, novelInput());
  if (!novel.ok) throw new Error("novel failed");
  return { db, actor, novelId: novel.novel.id };
}

describe("search and replace", () => {
  test("counts matches, then changes only the Burmese text", async () => {
    const { db, actor, novelId } = await writer();
    await createChapter(db, actor, novelId, chapterInput({ body: "မက်", titleMy: "မက်", bodyMy: "မက် နှင့် မက် 100%" }));
    await createChapter(db, actor, novelId, chapterInput({ bodyMy: "အခြား" }));

    const found = await findInChapters(db, actor, novelId, "မက်");
    expect(found).toMatchObject({ ok: true, chapters: 1, matches: 3 });
    expect(found.ok && found.samples[0].number).toBe(1);
    expect(await findInChapters(db, actor, novelId, "%")).toMatchObject({ chapters: 1, matches: 1 });

    expect(await replaceInChapters(db, actor, novelId, "မက်", "မက်ဂ်")).toEqual({ ok: true, chapters: 1, skipped: 0 });
    const [first, second] = await listChapters(db, novelId);
    expect(first).toMatchObject({ body: "မက်", titleMy: "မက်ဂ်", bodyMy: "မက်ဂ် နှင့် မက်ဂ် 100%" });
    expect(second.bodyMy).toBe("အခြား");
  });

  test("does not empty a published chapter", async () => {
    const { db, actor, novelId } = await writer();
    await createChapter(db, actor, novelId, chapterInput({ bodyMy: "Mag", hidden: false }));
    expect(await replaceInChapters(db, actor, novelId, "Mag", "")).toEqual({ ok: true, chapters: 0, skipped: 1 });
    expect((await listChapters(db, novelId))[0].bodyMy).toBe("Mag");
  });

  test("refuses another writer and an empty search", async () => {
    const { db, actor, novelId } = await writer();
    await createChapter(db, actor, novelId, chapterInput({ bodyMy: "Mag" }));
    const other = await signUp(db, { email: "other@example.com", password: "password1" });
    if (!other.ok) throw new Error(other.error);
    expect(await replaceInChapters(db, { ...other.user, role: "author" }, novelId, "Mag", "x")).toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(await findInChapters(db, actor, novelId, "  ")).toEqual({ ok: false, error: "find" });
    expect((await listChapters(db, novelId))[0].bodyMy).toBe("Mag");
  });
});
