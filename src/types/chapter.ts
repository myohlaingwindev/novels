export type ChapterInput = {
  title: string;
  body: string;
  titleMy: string;
  bodyMy: string;
  hidden: boolean;
  // Left out, a new chapter takes the next number and an edited chapter keeps its own.
  number?: number;
};

export type Chapter = {
  id: number;
  novelId: number;
  number: number;
  title: string;
  body: string;
  titleMy: string;
  bodyMy: string;
  hidden: boolean;
  createdAt: number;
  updatedAt: number;
};

export type IncomingChapterInput = {
  novelId: number;
  title: string;
  body: string;
  titleMy: string;
  bodyMy: string;
  hidden: boolean;
};

export type ChapterText = {
  number: number;
  title: string;
  body: string;
  titleMy: string;
  bodyMy: string;
};

export type IncomingChapterResult =
  | { ok: true; chapter: Chapter }
  | { ok: false; error: "unauthorized" | "missing" | "forbidden" | "burmeseBody" | "number" };

export type ReadChapterResult = ({ ok: true } & ChapterText) | { ok: false; error: "missing" };

export type ChapterListItem = {
  number: number;
  title: string;
  titleMy: string;
  hidden: boolean;
};

export type ChapterListResult =
  | { ok: true; novelId: number; chapters: ChapterListItem[] }
  | { ok: false; error: "missing" };

export type ReplaceError = "forbidden" | "missing" | "find";

export type ReplaceMatches =
  | { ok: true; chapters: number; matches: number; samples: { number: number; text: string }[] }
  | { ok: false; error: ReplaceError };

export type ReplaceResult = { ok: true; chapters: number; skipped: number } | { ok: false; error: ReplaceError };

export type SearchReplaceState =
  | { find: string; chapters: number; matches: number; samples: { number: number; text: string }[] }
  | { done: string }
  | { error: string }
  | null;
