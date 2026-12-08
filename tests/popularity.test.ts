import { describe, expect, test } from "vitest";
import { setAuthorGrant, signUp } from "@/services/auth/users";
import { createChapter } from "@/services/novels/chapters";
import { createNovel } from "@/services/novels/novels";
import { weeklyReaders } from "@/services/reading/popularity";
import { novelInput, testDb } from "./helpers";

describe("weeklyReaders", () => {
  test("counts the readers of the last seven days", async () => {
    const db = await testDb();
    const owner = await signUp(db, { email: "writer@example.com", password: "password1" });
    const reader = await signUp(db, { email: "reader@example.com", password: "password1" });
    if (!owner.ok || !reader.ok) throw new Error("sign up failed");
    await setAuthorGrant(db, "admin", owner.user.id, true);
    const actor = { ...owner.user, role: "author" as const };
    const novel = await createNovel(db, actor, novelInput());
    if (!novel.ok) throw new Error(novel.error);
    const chapter = await createChapter(db, actor, novel.novel.id, {
      number: 1,
      title: "One",
      body: "Text",
      titleMy: "တစ်",
      bodyMy: "စာ",
      hidden: false,
    });
    if (!chapter.ok) throw new Error(chapter.error);
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    for (const [userId, updatedAt] of [
      [owner.user.id, now - 8 * day],
      [reader.user.id, now - day],
    ] as const) {
      await db.progress.create({ data: { userId, novelId: novel.novel.id, chapterId: chapter.chapter.id, updatedAt } });
    }
    expect(await weeklyReaders(db, now)).toEqual(new Map([[novel.novel.id, 1]]));
  });
});
