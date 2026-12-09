// Translating chapters with Gemini. This mirrors novel-translator/src/batch.ts, which runs the same job from a PC.
export type GlossaryPair = { source: string; burmese: string };
export type Translation = { titleMy: string; bodyMy: string };

export type BatchResult =
  | { ok: true; translations: Translation[] }
  | { ok: false; error: string; status?: number };

const twelveMinutes = 12 * 60 * 1000;

export function geminiUrl(model: string, method: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:${method}`;
}

// Returns the translations from the first chapter up to the last complete one.
export async function translateBatch(
  input: { model: string; chapters: { title: string; body: string }[]; glossary: GlossaryPair[]; apiKey: string },
  fetchImpl: typeof fetch = fetch,
): Promise<BatchResult> {
  const apiKey = input.apiKey.trim();
  if (!apiKey) return { ok: false, error: "GEMINI_API_KEY is not set on the site." };
  try {
    // Streamed, because several chapters take longer than one plain reply is allowed to.
    const response = await fetchImpl(geminiUrl(input.model, "streamGenerateContent?alt=sse"), {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt(input) }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(twelveMinutes),
    });
    if (!response.ok) {
      return { ok: false, status: response.status, error: `Gemini answered ${response.status}. ${await reason(response)}`.trim() };
    }
    const { text, finish } = readStream(await response.text());
    const translations = readBatch(text, input.chapters);
    if (translations.length === 0) {
      return { ok: false, error: `Gemini's answer had no complete chapter (${finish || "no reason given"}).` };
    }
    return { ok: true, translations };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Gemini could not be reached." };
  }
}

async function reason(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { error?: { message?: unknown } };
    return typeof payload.error?.message === "string" ? payload.error.message.slice(0, 300) : "";
  } catch {
    return "";
  }
}

function prompt(input: { chapters: { title: string; body: string }[]; glossary: GlossaryPair[] }): string {
  const terms = input.glossary.map((term) => `${term.source} = ${term.burmese}`).join("\n");
  return [
    `Translate these ${input.chapters.length} English chapters into Burmese.`,
    'Return JSON only: {"chapters":[{"id":1,"titleMy":"…","bodyMy":"…"}]}, one item per chapter, in order.',
    "Translate every sentence. Never shorten or summarise a chapter.",
    "Keep a blank line between paragraphs.",
    "Use each glossary source term as its Burmese form.",
    terms,
    ...input.chapters.flatMap((chapter, index) => [`=== id ${index + 1} ===`, `Title: ${chapter.title}`, chapter.body]),
  ].join("\n");
}

export function readStream(stream: string): { text: string; finish: string } {
  let text = "";
  let finish = "";
  for (const line of stream.split("\n")) {
    if (!line.startsWith("data:")) continue;
    try {
      const chunk = JSON.parse(line.slice(5)) as {
        candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
      };
      const candidate = chunk.candidates?.[0];
      for (const part of candidate?.content?.parts ?? []) if (!part.thought) text += part.text ?? "";
      finish = candidate?.finishReason ?? finish;
    } catch {
      // A line that is not JSON carries no text.
    }
  }
  return { text, finish };
}

export function readBatch(text: string, chapters: { body: string }[]): Translation[] {
  let value: unknown;
  try {
    value = JSON.parse(text.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, ""));
  } catch {
    return [];
  }
  const items = (value as { chapters?: unknown } | null)?.chapters;
  if (!Array.isArray(items)) return [];
  const translations: Translation[] = [];
  for (const [index, chapter] of chapters.entries()) {
    const item = items.find((entry) => Number((entry as { id?: unknown })?.id) === index + 1) as
      | { titleMy?: unknown; bodyMy?: unknown }
      | undefined;
    if (typeof item?.titleMy !== "string" || typeof item.bodyMy !== "string") break;
    const bodyMy = item.bodyMy.trim();
    // Burmese runs longer than English, so a much shorter text has been cut or summarised.
    if (bodyMy.length < chapter.body.length * 0.7) break;
    translations.push({ titleMy: item.titleMy.trim(), bodyMy });
  }
  return translations;
}

// The models a key can use for translating, from Google's own list.
export async function listGeminiModels(
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ id: string; label: string }[] | null> {
  if (!apiKey.trim()) return null;
  try {
    const response = await fetchImpl("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", {
      headers: { "x-goog-api-key": apiKey.trim() },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      models?: { name?: string; displayName?: string; supportedGenerationMethods?: string[] }[];
    };
    const skip = /tts|image|embed|robotics|computer-use|transcribe|live|audio|omni|customtools|latest/i;
    return (payload.models ?? [])
      .filter((model) => model.name?.startsWith("models/gemini-") && model.supportedGenerationMethods?.includes("generateContent"))
      .map((model) => ({ id: model.name!.slice("models/".length), label: model.displayName ?? model.name!.slice(7) }))
      .filter((model) => !skip.test(model.id))
      .sort((a, b) => a.id.localeCompare(b.id));
  } catch {
    return null;
  }
}
