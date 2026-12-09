import { describe, expect, test } from "vitest";
import { setAdminByEmail, setAuthorGrant, signUp } from "@/services/auth/users";
import { getNovelCover, imageType, maxCoverBytes, removeNovelCover, setNovelCover } from "@/services/novels/cover";
import { createNovel, getNovelById } from "@/services/novels/novels";
import { novelInput, testDb } from "./helpers";

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

async function setup() {
  const db = await testDb();
  const admin = await signUp(db, { email: "owner@example.com", password: "password1" });
  if (!admin.ok) throw new Error(admin.error);
  await setAdminByEmail(db, admin.user.email);
  const made = await signUp(db, { email: "author@example.com", password: "password1" });
  if (!made.ok) throw new Error(made.error);
  await setAuthorGrant(db, "admin", made.user.id, true);
  const author = { id: Number(made.user.id), role: "author" as const };
  const created = await createNovel(db, author, novelInput());
  if (!created.ok) throw new Error("create failed");
  return { db, author, novelId: created.novel.id };
}

describe("novel covers", () => {
  test("recognises images by content and refuses anything else", () => {
    expect(imageType(jpeg)).toBe("image/jpeg");
    expect(imageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0]))).toBe("image/png");
    expect(imageType(new TextEncoder().encode("RIFF1234WEBPVP8 "))).toBe("image/webp");
    expect(imageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });

  test("the owner sets, replaces and removes a cover", async () => {
    const { db, author, novelId } = await setup();
    expect((await getNovelById(db, novelId))?.coverAt).toBeNull();
    expect(await setNovelCover(db, author, novelId, jpeg)).toEqual({ ok: true });
    expect((await getNovelById(db, novelId))?.coverAt).toBeGreaterThan(0);
    expect(await setNovelCover(db, author, novelId, new Uint8Array([0xff, 0xd8, 0xff, 9]))).toEqual({ ok: true });
    const stored = await getNovelCover(db, "dawn");
    expect(stored?.type).toBe("image/jpeg");
    expect([...(stored?.bytes ?? [])]).toEqual([0xff, 0xd8, 0xff, 9]);
    expect(await removeNovelCover(db, author, novelId)).toEqual({ ok: true });
    expect(await getNovelCover(db, "dawn")).toBeNull();
    expect((await getNovelById(db, novelId))?.coverAt).toBeNull();
  });

  test("rejects other types, empty and oversized files, and other people's novels", async () => {
    const { db, author, novelId } = await setup();
    expect(await setNovelCover(db, author, novelId, new TextEncoder().encode("<svg/>"))).toEqual({ ok: false, error: "type" });
    expect(await setNovelCover(db, author, novelId, new Uint8Array(0))).toEqual({ ok: false, error: "size" });
    const big = new Uint8Array(maxCoverBytes + 1);
    big.set(jpeg);
    expect(await setNovelCover(db, author, novelId, big)).toEqual({ ok: false, error: "size" });
    expect(await setNovelCover(db, { ...author, id: author.id + 1 }, novelId, jpeg)).toEqual({ ok: false, error: "forbidden" });
    expect(await setNovelCover(db, { ...author, role: "user" }, novelId, jpeg)).toEqual({ ok: false, error: "forbidden" });
    expect(await getNovelCover(db, "dawn")).toBeNull();
  });
});
