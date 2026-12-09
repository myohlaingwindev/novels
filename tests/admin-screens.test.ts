import { describe, expect, test } from "vitest";
import type { AppDb } from "@/db/client";
import { adminDashboard } from "@/services/admin/dashboard";
import { setAdminByEmail, setAuthorGrant, signUp } from "@/services/auth/users";
import { listNovelsForAdmin, setNovelBlocked } from "@/services/novels/admin";
import { createNovel, getNovelById, updateNovel } from "@/services/novels/novels";
import { listNovelsForLibrary } from "@/services/reading/reading";
import { novelInput, testDb } from "./helpers";

const admin = { role: "admin" as const };

async function account(db: AppDb, email: string) {
  const result = await signUp(db, { email, password: "password1" });
  if (!result.ok) throw new Error(result.error);
  return result.user;
}

async function publishedNovel(db: AppDb) {
  const owner = await account(db, "owner@example.com");
  await setAdminByEmail(db, owner.email);
  const user = await account(db, "author@example.com");
  await setAuthorGrant(db, "admin", user.id, true);
  const author = { ...user, role: "author" as const };
  const created = await createNovel(db, author, novelInput({ titleMy: "အရုဏ်", hidden: false }));
  if (!created.ok) throw new Error(created.error);
  return { author, novel: created.novel };
}

describe("admin novels", () => {
  test("only an admin can unpublish", async () => {
    const db = await testDb();
    const { author, novel } = await publishedNovel(db);
    expect(await setNovelBlocked(db, author, novel.id, true)).toEqual({ ok: false, error: "forbidden" });
    expect(await setNovelBlocked(db, admin, novel.id + 100, true)).toEqual({ ok: false, error: "missing" });
  });

  test("an unpublished novel leaves the library and its author cannot publish it", async () => {
    const db = await testDb();
    const { author, novel } = await publishedNovel(db);
    expect(await listNovelsForLibrary(db, author.id)).toHaveLength(1);
    await setNovelBlocked(db, admin, novel.id, true);
    expect(await listNovelsForLibrary(db, author.id)).toHaveLength(0);
    const input = novelInput({ titleMy: "အရုဏ်", hidden: false });
    expect(await updateNovel(db, author, novel.id, input)).toEqual({ ok: false, error: "blocked" });
    const draft = await updateNovel(db, author, novel.id, { ...input, hidden: true });
    expect(draft.ok).toBe(true);
    expect((await listNovelsForAdmin(db))[0].status).toBe("unpublished");
  });

  test("publishing again puts it back and lets the author edit it", async () => {
    const db = await testDb();
    const { author, novel } = await publishedNovel(db);
    await setNovelBlocked(db, admin, novel.id, true);
    await setNovelBlocked(db, admin, novel.id, false);
    expect(await listNovelsForLibrary(db, author.id)).toHaveLength(1);
    expect(await getNovelById(db, novel.id)).toMatchObject({ blocked: false, hidden: false });
  });

  test("it stays a draft if the title was removed in both languages", async () => {
    const db = await testDb();
    const { author, novel } = await publishedNovel(db);
    await setNovelBlocked(db, admin, novel.id, true);
    await updateNovel(db, author, novel.id, novelInput({ title: "", titleMy: "", hidden: true }));
    await setNovelBlocked(db, admin, novel.id, false);
    expect(await getNovelById(db, novel.id)).toMatchObject({ blocked: false, hidden: true });
  });

  test("an author's own draft is not published by an admin", async () => {
    const db = await testDb();
    const { author, novel } = await publishedNovel(db);
    await updateNovel(db, author, novel.id, novelInput({ titleMy: "အရုဏ်", hidden: true }));
    await setNovelBlocked(db, admin, novel.id, false);
    expect(await getNovelById(db, novel.id)).toMatchObject({ hidden: true });
  });
});

describe("admin dashboard", () => {
  test("counts users, published novels, credits by day and promotions ending", async () => {
    const db = await testDb();
    const { author } = await publishedNovel(db);
    const now = Date.parse("2026-12-09T05:00:00Z");
    const day = 24 * 60 * 60 * 1000;
    const entry = { userId: author.id, balanceAfter: 0 };
    await db.creditEntry.createMany({
      data: [
        { ...entry, kind: "adjustment", amount: 5, createdAt: now },
        { ...entry, kind: "adjustment", amount: -2, createdAt: now },
        { ...entry, kind: "unlock", amount: -1, createdAt: now - day },
        { ...entry, kind: "adjustment", amount: 9, createdAt: now - 40 * day },
      ],
    });
    const promotion = { kind: "bonus", value: 1, createdAt: now };
    await db.promotion.createMany({
      data: [
        { ...promotion, name: "Soon", endsOn: "2026-12-15", active: true },
        { ...promotion, name: "Later", endsOn: "2026-12-16", active: true },
        { ...promotion, name: "Paused", endsOn: "2026-12-10", active: false },
      ],
    });
    const data = await adminDashboard(db, now);
    expect(data).toMatchObject({ users: 2, publishedNovels: 1, creditsToday: 5, openReports: 0, promotionsEnding: 1 });
    expect(data.creditDays).toHaveLength(30);
    expect(data.creditDays.at(-1)).toEqual({ day: "2026-12-09", earned: 5, spent: 0 });
    expect(data.creditDays.at(-2)).toEqual({ day: "2026-12-08", earned: 0, spent: 1 });
    expect(data.topNovels).toEqual([]);
  });
});
