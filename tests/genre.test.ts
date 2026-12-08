import { describe, expect, test } from "vitest";
import { setAdminByEmail, setAuthorGrant, signUp } from "@/services/auth/users";
import { addGenre, deleteGenre, familySlugs, genreLabel, genreTree, listGenres, moveGenre, updateGenre } from "@/services/novels/genre";
import { createNovel } from "@/services/novels/novels";
import { novelInput, testDb } from "./helpers";

async function writer() {
  const db = await testDb();
  const owner = await signUp(db, { email: "owner@example.com", password: "password1" });
  if (!owner.ok) throw new Error(owner.error);
  await setAdminByEmail(db, owner.user.email);
  const author = await signUp(db, { email: "writer@example.com", password: "password1" });
  if (!author.ok) throw new Error(author.error);
  await setAuthorGrant(db, "admin", author.user.id, true);
  return { db, actor: { ...author.user, role: "author" as const } };
}

describe("genres", () => {
  test("labels a genre from the list and falls back to the slug", () => {
    expect(genreLabel([{ slug: "xianxia", label: "Xianxia" }], "xianxia")).toBe("Xianxia");
    expect(genreLabel([], "myth")).toBe("myth");
  });

  test("keeps the original labels for the built-in genres", async () => {
    const db = await testDb();
    expect((await listGenres(db)).map((genre) => [genre.slug, genre.label])).toEqual([
      ["english", "English fiction"],
      ["wuxia", "Wuxia"],
      ["xianxia", "Xianxia"],
    ]);
  });

  test("rejects a blank label and a duplicate slug", async () => {
    const { db, actor } = await writer();
    expect(await addGenre(db, actor, { label: "  ", labelMy: "က" })).toEqual({ ok: false, error: "label" });
    expect(await addGenre(db, actor, { label: "Xianxia", labelMy: "ရှန်းရှား" })).toEqual({ ok: false, error: "duplicate" });
    const added = await addGenre(db, actor, { label: " Historical ", labelMy: " သမိုင်း " });
    if (!added.ok) throw new Error("add failed");
    expect(added.genre.slug).toBe("historical");
    expect(added.genre.label).toBe("Historical");
    expect(added.genre.labelMy).toBe("သမိုင်း");
    const reader = await signUp(db, { email: "reader@example.com", password: "password1" });
    if (!reader.ok) throw new Error(reader.error);
    expect(await addGenre(db, reader.user, { label: "Myth", labelMy: "ဒဏ္ဍာရီ" })).toEqual({ ok: false, error: "forbidden" });
  });

  test("renames a genre without changing its address and refuses a delete that novels still use", async () => {
    const { db, actor } = await writer();
    const current = (await listGenres(db)).find((genre) => genre.slug === "xianxia");
    if (!current) throw new Error("xianxia missing");
    const renamed = await updateGenre(db, actor, current.id, { label: "Immortal", labelMy: "နတ်" });
    if (!renamed.ok) throw new Error("rename failed");
    expect(renamed.genre.slug).toBe("xianxia");
    expect(renamed.genre.label).toBe("Immortal");
    const novel = await createNovel(db, actor, novelInput());
    if (!novel.ok) throw new Error("novel failed");
    expect(await deleteGenre(db, actor, current.id)).toEqual({ ok: false, error: "used" });
    const extra = await addGenre(db, actor, { label: "Myth", labelMy: "ဒဏ္ဍာရီ" });
    if (!extra.ok) throw new Error("extra failed");
    expect(await deleteGenre(db, actor, extra.genre.id)).toEqual({ ok: true });
    expect((await listGenres(db)).some((genre) => genre.slug === "myth")).toBe(false);
  });

  test("stores a chosen slug and lets an admin move a genre", async () => {
    const { db, actor } = await writer();
    const added = await addGenre(db, actor, { label: "Court tale", labelMy: "နန်းတွင်း", slug: "Court Tale" });
    if (!added.ok) throw new Error("add failed");
    expect(added.genre.slug).toBe("court-tale");
    const admin = { ...actor, role: "admin" as const };
    const xianxia = (await listGenres(db)).find((genre) => genre.slug === "xianxia");
    if (!xianxia) throw new Error("xianxia missing");
    expect(await moveGenre(db, actor, xianxia.id, "up")).toEqual({ ok: false, error: "forbidden" });
    expect(await moveGenre(db, admin, xianxia.id, "up")).toEqual({ ok: true });
    expect((await listGenres(db)).map((genre) => genre.slug)).toEqual(["english", "xianxia", "wuxia", "court-tale"]);
  });
});

describe("sub-genres", () => {
  test("keeps one level, protects a parent with children and moves among siblings", async () => {
    const { db, actor } = await writer();
    const add = async (label: string, parentSlug?: string) => {
      const added = await addGenre(db, actor, { label, labelMy: label, parentSlug });
      if (!added.ok) throw new Error(added.error);
      return added.genre;
    };
    const fantasy = await add("Fantasy");
    const epic = await add("Epic", "fantasy");
    const urban = await add("Urban", "fantasy");
    expect(epic.parentSlug).toBe("fantasy");
    expect(await addGenre(db, actor, { label: "Deep", labelMy: "က", parentSlug: "epic" })).toEqual({ ok: false, error: "parent" });
    expect(await updateGenre(db, actor, fantasy.id, { label: "Fantasy", labelMy: "က", parentSlug: "wuxia" })).toEqual({
      ok: false,
      error: "parent",
    });
    expect(await deleteGenre(db, actor, fantasy.id)).toEqual({ ok: false, error: "children" });

    const admin = { ...actor, role: "admin" as const };
    await moveGenre(db, admin, urban.id, "up");
    const list = await listGenres(db);
    expect(familySlugs(list, "fantasy")).toEqual(["fantasy", "urban", "epic"]);
    expect(genreTree(list).map((genre) => genre.slug).slice(-3)).toEqual(["fantasy", "urban", "epic"]);

    const edited = await updateGenre(db, actor, epic.id, { label: "Epic", labelMy: "က", parentSlug: "", description: " Big. " });
    if (!edited.ok) throw new Error(edited.error);
    expect(edited.genre).toMatchObject({ parentSlug: "", description: "Big." });
  });
});
