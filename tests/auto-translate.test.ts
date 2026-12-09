import { describe, expect, test } from "vitest";
import { setAdminByEmail, signUp } from "@/services/auth/users";
import { createChapter } from "@/services/novels/chapters";
import { addGlossaryTerm } from "@/services/novels/glossary";
import { createNovel } from "@/services/novels/novels";
import { readBatch, readStream } from "@/services/translation/gemini";
import { runAutoTranslate } from "@/services/translation/run";
import {
  getTranslationSettings,
  saveTranslationSettings,
  setAutoTranslate,
  translationOverview,
} from "@/services/translation/settings";
import { chapterInput, novelInput, testDb } from "./helpers";

async function setup(chapters = 5) {
  const db = await testDb();
  const signed = await signUp(db, { email: "owner@example.com", password: "password1" });
  if (!signed.ok) throw new Error(signed.error);
  await setAdminByEmail(db, signed.user.email);
  const actor = { id: Number(signed.user.id), role: "admin" as const };
  const novel = await createNovel(db, actor, novelInput());
  if (!novel.ok) throw new Error("novel failed");
  for (let index = 1; index <= chapters; index += 1) {
    await createChapter(db, actor, novel.novel.id, chapterInput({ title: `C${index}`, body: "x".repeat(20) }));
  }
  return { db, actor, novelId: novel.novel.id };
}

// A Gemini that translates every chapter in the prompt, as a server-sent stream.
function gemini(calls: { url: string; prompt: string }[], status = 200): typeof fetch {
  return async (url, init) => {
    const prompt = JSON.parse(String(init?.body)).contents[0].parts[0].text as string;
    calls.push({ url: String(url), prompt });
    if (status !== 200) return Response.json({ error: { message: "Quota" } }, { status });
    const count = (prompt.match(/=== id \d+ ===/g) ?? []).length;
    const chapters = Array.from({ length: count }, (_, index) => ({ id: index + 1, titleMy: `အခန်း ${index + 1}`, bodyMy: "မ".repeat(30) }));
    const chunk = { candidates: [{ content: { parts: [{ text: JSON.stringify({ chapters }) }] }, finishReason: "STOP" }] };
    return new Response(`data: ${JSON.stringify(chunk)}\n\n`);
  };
}

describe("auto translate settings", () => {
  test("keeps the model and batch size, refusing bad ones", async () => {
    const db = await testDb();
    expect(await getTranslationSettings(db)).toMatchObject({ model: "gemini-3.5-flash-lite", batchSize: 3 });
    expect(await saveTranslationSettings(db, { model: "gemini-3.1-flash-lite", batchSize: 5 })).toEqual({ ok: true });
    expect(await getTranslationSettings(db)).toMatchObject({ model: "gemini-3.1-flash-lite", batchSize: 5 });
    expect(await saveTranslationSettings(db, { model: "x; drop", batchSize: 5 })).toEqual({ ok: false, error: "model" });
    expect(await saveTranslationSettings(db, { model: "gemini-3.5-flash", batchSize: 11 })).toEqual({ ok: false, error: "batch" });
    expect((await getTranslationSettings(db)).model).toBe("gemini-3.1-flash-lite");
  });
});

describe("runAutoTranslate", () => {
  test("does nothing until a novel is switched on", async () => {
    const { db } = await setup();
    const calls: { url: string; prompt: string }[] = [];
    expect(await runAutoTranslate(db, "key", gemini(calls))).toEqual({ status: "idle" });
    expect(calls).toHaveLength(0);
  });

  test("translates the next chapters each run, keeps them drafts, and finishes the novel", async () => {
    const { db, actor, novelId } = await setup(5);
    await addGlossaryTerm(db, actor, novelId, { source: "sect", burmese: "ဂိုဏ်း", note: "" });
    await saveTranslationSettings(db, { model: "gemini-3.1-flash-lite", batchSize: 2 });
    await setAutoTranslate(db, novelId, true);
    const calls: { url: string; prompt: string }[] = [];
    const fetchImpl = gemini(calls);

    expect(await runAutoTranslate(db, "key", fetchImpl)).toEqual({ status: "done", translated: 2, novels: 1 });
    expect(calls[0].url).toContain("models/gemini-3.1-flash-lite:streamGenerateContent");
    expect(calls[0].prompt).toContain("sect = ဂိုဏ်း");
    expect(calls[0].prompt).toContain("Title: C1");
    expect(calls[0].prompt).not.toContain("Title: C3");
    expect((await translationOverview(db))[0]).toMatchObject({ translated: 2, pending: 3, total: 5, enabled: true, error: "" });

    await runAutoTranslate(db, "key", fetchImpl);
    expect(calls[1].prompt).toContain("Title: C3");
    await runAutoTranslate(db, "key", fetchImpl);
    expect(await runAutoTranslate(db, "key", fetchImpl)).toEqual({ status: "done", translated: 0, novels: 1 });
    const overview = (await translationOverview(db))[0];
    expect(overview).toMatchObject({ translated: 5, pending: 0 });
    expect(overview.ranAt).toEqual(expect.any(Number));
    // Never published by the job.
    expect(await db.chapter.count({ where: { novelId, hidden: false } })).toBe(0);
  });

  test("a used-up quota pauses runs and shows the error, and saving settings lifts the pause", async () => {
    const { db, novelId } = await setup(2);
    await setAutoTranslate(db, novelId, true);
    const calls: { url: string; prompt: string }[] = [];
    expect(await runAutoTranslate(db, "key", gemini(calls, 429), () => 1_000)).toEqual({ status: "done", translated: 0, novels: 1 });
    expect((await translationOverview(db))[0].error).toContain("429");
    expect(await runAutoTranslate(db, "key", gemini(calls), () => 2_000)).toEqual({ status: "paused" });
    expect(calls).toHaveLength(1);
    await saveTranslationSettings(db, { model: "gemini-3.5-flash-lite", batchSize: 3 });
    expect(await runAutoTranslate(db, "key", gemini(calls), () => 3_000)).toEqual({ status: "done", translated: 2, novels: 1 });
  });

  test("a second run at the same time is turned away", async () => {
    const { db, novelId } = await setup(1);
    await setAutoTranslate(db, novelId, true);
    await db.translationSettings.create({ data: { id: 1, lockUntil: 10_000 } });
    expect(await runAutoTranslate(db, "key", gemini([]), () => 5_000)).toEqual({ status: "busy" });
    expect(await runAutoTranslate(db, "key", gemini([]), () => 20_000)).toMatchObject({ status: "done", translated: 1 });
    expect(Number((await db.translationSettings.findUnique({ where: { id: 1 } }))?.lockUntil)).toBe(0);
  });
});

describe("reading Gemini's answer", () => {
  test("drops a chapter that came back far too short and everything after it", () => {
    const text = JSON.stringify({
      chapters: [
        { id: 1, titleMy: "က", bodyMy: "မ".repeat(30) },
        { id: 2, titleMy: "ခ", bodyMy: "မ" },
        { id: 3, titleMy: "ဂ", bodyMy: "မ".repeat(30) },
      ],
    });
    expect(readBatch(text, [{ body: "x".repeat(20) }, { body: "x".repeat(20) }, { body: "x".repeat(20) }])).toHaveLength(1);
    expect(readStream('data: {"candidates":[{"content":{"parts":[{"text":"a"},{"text":"b","thought":true}]}}]}\n').text).toBe("a");
  });
});
