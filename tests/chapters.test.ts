import { describe, expect, test } from "vitest";
import { setAdminByEmail, signUp } from "@/services/auth/users";
import {
  createChapter,
  deleteChapter,
  deleteChapters,
  listChapters,
  moveChapter,
  setChaptersHidden,
  updateChapter,
} from "@/services/novels/chapters";
import { createNovel } from "@/services/novels/novels";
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

describe("chapters", () => {
  test("numbers chapters from 1 and does not reuse a deleted number", async () => {
    const { db, actor, novelId } = await writer();
    const first = await createChapter(db, actor, novelId, chapterInput({ title: "A", body: "One" }));
    const second = await createChapter(db, actor, novelId, chapterInput({ title: "B", body: "Two" }));
    const third = await createChapter(db, actor, novelId, chapterInput({ title: "C", body: "Three" }));
    if (!first.ok || !second.ok || !third.ok) throw new Error("create failed");
    await deleteChapter(db, actor, second.chapter.id);
    const fourth = await createChapter(db, actor, novelId, chapterInput({ title: "D", body: "Four" }));
    if (!fourth.ok) throw new Error("create failed");
    expect((await listChapters(db, novelId)).map((chapter) => chapter.number)).toEqual([1, 3, 4]);
  });

  test("stores a chapter with a blank English title and body", async () => {
    const { db, actor, novelId } = await writer();
    const created = await createChapter(db, actor, novelId, chapterInput({ title: "   ", body: "" }));
    if (!created.ok) throw new Error("create failed");
    expect(created.chapter.title).toBe("");
    expect(created.chapter.body).toBe("");
  });

  test("another writer cannot delete the chapter", async () => {
    const { db, actor, novelId } = await writer();
    const created = await createChapter(db, actor, novelId, chapterInput({ title: "A", body: "One" }));
    if (!created.ok) throw new Error("create failed");
    const other = await signUp(db, { email: "other@example.com", password: "password1" });
    if (!other.ok) throw new Error(other.error);
    expect(await deleteChapter(db, { ...other.user, role: "author" }, created.chapter.id)).toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(await listChapters(db, novelId)).toHaveLength(1);
  });

  test("moves a chapter past its neighbour and leaves the ends alone", async () => {
    const { db, actor, novelId } = await writer();
    for (const title of ["A", "B", "C"]) await createChapter(db, actor, novelId, chapterInput({ title }));
    const [first, , third] = await listChapters(db, novelId);
    await moveChapter(db, actor, third.id, "up");
    await moveChapter(db, actor, first.id, "up");
    expect((await listChapters(db, novelId)).map((chapter) => [chapter.number, chapter.title])).toEqual([
      [1, "A"],
      [2, "C"],
      [3, "B"],
    ]);
  });

  test("publishes only the selected chapters that have text", async () => {
    const { db, actor, novelId } = await writer();
    await createChapter(db, actor, novelId, chapterInput({ title: "A", bodyMy: "တစ်" }));
    await createChapter(db, actor, novelId, chapterInput({ title: "B", body: "" }));
    await createChapter(db, actor, novelId, chapterInput({ title: "C", bodyMy: "သုံး" }));
    const ids = (await listChapters(db, novelId)).slice(0, 2).map((chapter) => chapter.id);
    expect(await setChaptersHidden(db, actor, novelId, ids, false)).toEqual({ ok: true, skipped: 1 });
    expect((await listChapters(db, novelId)).map((chapter) => chapter.hidden)).toEqual([false, true, true]);
  });

  test("deletes the selected chapters, and only for the owner", async () => {
    const { db, actor, novelId } = await writer();
    for (const title of ["A", "B", "C"]) await createChapter(db, actor, novelId, chapterInput({ title }));
    const ids = (await listChapters(db, novelId)).slice(0, 2).map((chapter) => chapter.id);
    const other = await signUp(db, { email: "other@example.com", password: "password1" });
    if (!other.ok) throw new Error(other.error);
    expect(await deleteChapters(db, { ...other.user, role: "author" }, novelId, ids)).toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(await deleteChapters(db, actor, novelId, ids)).toEqual({ ok: true });
    expect((await listChapters(db, novelId)).map((chapter) => chapter.title)).toEqual(["C"]);
  });

  test("changes a chapter number, but never to one already used", async () => {
    const { db, actor, novelId } = await writer();
    await createChapter(db, actor, novelId, chapterInput({ title: "A" }));
    const second = await createChapter(db, actor, novelId, chapterInput({ title: "B" }));
    if (!second.ok) throw new Error("create failed");
    for (const number of [1, 0, 1.5]) {
      expect(await updateChapter(db, actor, second.chapter.id, { ...chapterInput(), number })).toEqual({
        ok: false,
        error: "number",
      });
    }
    expect(await createChapter(db, actor, novelId, { ...chapterInput(), number: 2 })).toEqual({ ok: false, error: "number" });
    await updateChapter(db, actor, second.chapter.id, { ...chapterInput({ title: "B" }), number: 7 });
    expect((await listChapters(db, novelId)).map((chapter) => chapter.number)).toEqual([1, 7]);
  });

  test("a new chapter starts hidden", async () => {
    const { db, actor, novelId } = await writer();
    const created = await createChapter(db, actor, novelId, chapterInput());
    if (!created.ok) throw new Error("create failed");
    expect(created.chapter.hidden).toBe(true);
    expect(created.chapter.bodyMy).toBe("");
  });

  test("refuses to show a chapter with no text in either language and does not change the row", async () => {
    const { db, actor, novelId } = await writer();
    const created = await createChapter(db, actor, novelId, chapterInput({ body: "Source" }));
    if (!created.ok) throw new Error("create failed");
    expect(await updateChapter(db, actor, created.chapter.id, chapterInput({ hidden: false, body: "", bodyMy: "   " }))).toEqual({
      ok: false,
      error: "burmeseBody",
    });
    expect((await listChapters(db, novelId))[0]?.body).toBe("Source");
    expect((await listChapters(db, novelId))[0]?.hidden).toBe(true);
  });
});

describe("bulk changes on many chapters", () => {
  test("publishes and drafts more than one group of chapters at once, skipping the ones with no text", async () => {
    const { db, actor, novelId } = await writer();
    const ids: number[] = [];
    for (let index = 0; index < 120; index += 1) {
      const created = await createChapter(db, actor, novelId, chapterInput({ title: `C${index}`, body: index === 7 ? "" : "Text" }));
      if (!created.ok) throw new Error("create failed");
      ids.push(created.chapter.id);
    }
    expect(await setChaptersHidden(db, actor, novelId, ids, false)).toEqual({ ok: true, skipped: 1 });
    const chapters = await listChapters(db, novelId);
    expect(chapters.filter((chapter) => !chapter.hidden)).toHaveLength(119);
    expect(await setChaptersHidden(db, actor, novelId, ids, true)).toEqual({ ok: true, skipped: 0 });
    expect((await listChapters(db, novelId)).every((chapter) => chapter.hidden)).toBe(true);
  }, 30_000);
});
