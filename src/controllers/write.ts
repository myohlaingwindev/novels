"use server";

import { revalidatePath } from "next/cache";
import { forbidden, notFound, redirect } from "next/navigation";
import { canWrite } from "@/services/auth/access";
import type { FormState } from "@/controllers/auth";
import { requireUser } from "@/services/auth/current";
import { setPenName } from "@/services/auth/users";
import { getDatabase } from "@/db/client";
import {
  createChapter,
  deleteChapter,
  deleteChapters,
  moveChapter,
  setChaptersHidden,
  updateChapter,
} from "@/services/novels/chapters";
import { addGenre, deleteGenre, updateGenre } from "@/services/novels/genre";
import { addGlossaryTerm, deleteGlossaryTerm } from "@/services/novels/glossary";
import { grabChapterSource } from "@/services/novels/grab";
import {
  chapterWriteError,
  genreWriteError,
  glossaryWriteError,
  grabWriteError,
  novelWriteError,
} from "@/services/novels/messages";
import { maxCoverBytes, removeNovelCover, setNovelCover } from "@/services/novels/cover";
import { createNovel, deleteNovel, dropNovel, updateNovel } from "@/services/novels/novels";
import { findInChapters, replaceInChapters } from "@/services/novels/replace";
import type { SearchReplaceState } from "@/types/chapter";

function hiddenFromForm(formData: FormData) {
  return formData.get("hidden") === "true";
}

function genresFromForm(formData: FormData) {
  return [...new Set(formData.getAll("genre").map((value) => String(value).trim()).filter(Boolean))];
}

export async function createNovelAction(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const result = await createNovel(await getDatabase(), user, {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    genre: genresFromForm(formData)[0] ?? "",
    genres: genresFromForm(formData),
    titleMy: String(formData.get("titleMy") ?? ""),
    descriptionMy: String(formData.get("descriptionMy") ?? ""),
    sourceTitle: String(formData.get("sourceTitle") ?? ""),
    sourceContent: String(formData.get("sourceContent") ?? ""),
    sourceAuthor: String(formData.get("sourceAuthor") ?? ""),
    originAuthor: String(formData.get("originAuthor") ?? ""),
    hidden: hiddenFromForm(formData),
    status: String(formData.get("status") ?? ""),
    language: String(formData.get("language") ?? ""),
  });
  if (!result.ok && result.error === "slug") return { error: novelWriteError("slug") };
  if (!result.ok && result.error === "duplicate") return { error: novelWriteError("duplicate") };
  if (!result.ok && result.error === "genre") return { error: novelWriteError("genre") };
  if (!result.ok && result.error === "selector") return { error: novelWriteError("selector") };
  if (!result.ok && result.error === "burmeseTitle") return { error: novelWriteError("burmeseTitle") };
  if (!result.ok) forbidden();
  redirect(`/write/${result.novel.id}`);
}

export async function updateNovelAction(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const result = await updateNovel(await getDatabase(), user, Number(formData.get("id")), {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    genre: genresFromForm(formData)[0] ?? "",
    genres: genresFromForm(formData),
    titleMy: String(formData.get("titleMy") ?? ""),
    descriptionMy: String(formData.get("descriptionMy") ?? ""),
    sourceTitle: String(formData.get("sourceTitle") ?? ""),
    sourceContent: String(formData.get("sourceContent") ?? ""),
    sourceAuthor: String(formData.get("sourceAuthor") ?? ""),
    originAuthor: String(formData.get("originAuthor") ?? ""),
    hidden: hiddenFromForm(formData),
    status: String(formData.get("status") ?? ""),
    language: String(formData.get("language") ?? ""),
  });
  if (!result.ok && result.error === "genre") return { error: novelWriteError("genre") };
  if (!result.ok && result.error === "selector") return { error: novelWriteError("selector") };
  if (!result.ok && result.error === "burmeseTitle") return { error: novelWriteError("burmeseTitle") };
  if (!result.ok && result.error === "blocked") return { error: novelWriteError("blocked") };
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok) notFound();
  redirect(`/write/${result.novel.id}`);
}

export async function uploadCoverAction(formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const id = Number(formData.get("id"));
  const file = formData.get("cover");
  if (!(file instanceof File)) return { error: "Choose an image first." };
  const result = await setNovelCover(await getDatabase(), user, id, new Uint8Array(await file.arrayBuffer()));
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok && result.error === "missing") notFound();
  if (!result.ok && result.error === "type") return { error: "Use a JPEG, PNG or WebP image." };
  if (!result.ok) return { error: `The image must be under ${Math.round(maxCoverBytes / 1024)} KB.` };
  revalidatePath(`/write/${id}`);
  return null;
}

export async function removeCoverAction(formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const id = Number(formData.get("id"));
  const result = await removeNovelCover(await getDatabase(), user, id);
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok) notFound();
  revalidatePath(`/write/${id}`);
  return null;
}

export async function dropNovelAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const id = Number(formData.get("id"));
  const result = await dropNovel(await getDatabase(), user, id);
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok) notFound();
  redirect(`/write/${id}`);
}

export async function deleteNovelAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const id = Number(formData.get("id"));
  const result = await deleteNovel(await getDatabase(), user, id, String(formData.get("title") ?? ""));
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok && result.error === "missing") notFound();
  // A published novel or a wrong title deletes nothing; the page shows it again.
  if (!result.ok) redirect(`/write/${id}`);
  redirect("/write");
}

function chapterFromForm(formData: FormData) {
  const number = String(formData.get("number") ?? "").trim();
  // The Save draft and Publish buttons decide the status; otherwise the radio does.
  const intent = formData.get("intent");
  return {
    title: String(formData.get("title") ?? ""),
    body: String(formData.get("body") ?? ""),
    titleMy: String(formData.get("titleMy") ?? ""),
    bodyMy: String(formData.get("bodyMy") ?? ""),
    hidden: intent === "draft" ? true : intent === "publish" ? false : hiddenFromForm(formData),
    number: number === "" ? undefined : Number(number),
  };
}

export async function createChapterAction(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const novelId = Number(formData.get("novelId"));
  const result = await createChapter(await getDatabase(), user, novelId, chapterFromForm(formData));
  if (!result.ok && (result.error === "burmeseBody" || result.error === "number")) {
    return { error: chapterWriteError(result.error) };
  }
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok) notFound();
  redirect(`/write/${novelId}/chapters`);
}

export async function updateChapterAction(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const chapterId = Number(formData.get("chapterId"));
  const result = await updateChapter(await getDatabase(), user, chapterId, chapterFromForm(formData));
  if (!result.ok && (result.error === "burmeseBody" || result.error === "number")) {
    return { error: chapterWriteError(result.error) };
  }
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok) notFound();
  redirect(`/write/${result.chapter.novelId}/chapters`);
}

export async function deleteChapterAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const novelId = Number(formData.get("novelId"));
  const result = await deleteChapter(await getDatabase(), user, Number(formData.get("chapterId")));
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok) notFound();
  redirect(`/write/${novelId}/chapters`);
}

// The chapter list posts its filters and page back, so an action returns to the same view.
function chapterListPath(novelId: number, formData: FormData, extra: Record<string, string> = {}) {
  const params = new URLSearchParams(String(formData.get("view") ?? ""));
  params.delete("skipped");
  for (const [key, value] of Object.entries(extra)) params.set(key, value);
  const query = params.toString();
  return `/write/${novelId}/chapters${query ? `?${query}` : ""}`;
}

export async function moveChapterAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const novelId = Number(formData.get("novelId"));
  const direction = formData.get("direction") === "up" ? "up" : "down";
  const result = await moveChapter(await getDatabase(), user, Number(formData.get("chapterId")), direction);
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok) notFound();
  redirect(chapterListPath(novelId, formData));
}

export async function bulkChaptersAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const novelId = Number(formData.get("novelId"));
  const ids = formData.getAll("chapterId").map(Number).filter(Number.isInteger);
  const intent = formData.get("intent");
  if (ids.length === 0 || (intent !== "publish" && intent !== "draft" && intent !== "delete")) {
    redirect(chapterListPath(novelId, formData));
  }
  const db = await getDatabase();
  const result =
    intent === "delete"
      ? await deleteChapters(db, user, novelId, ids)
      : await setChaptersHidden(db, user, novelId, ids, intent === "draft");
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok) notFound();
  const skipped = "skipped" in result ? result.skipped : 0;
  redirect(chapterListPath(novelId, formData, skipped ? { skipped: String(skipped) } : {}));
}

export async function searchReplaceAction(_state: SearchReplaceState, formData: FormData): Promise<SearchReplaceState> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const novelId = Number(formData.get("novelId"));
  const find = String(formData.get("find") ?? "");
  const db = await getDatabase();
  const replacing = formData.get("intent") === "replace";
  const result = replacing
    ? await replaceInChapters(db, user, novelId, find, String(formData.get("replacement") ?? ""))
    : await findInChapters(db, user, novelId, find);
  if (!result.ok) {
    if (result.error === "forbidden") forbidden();
    if (result.error === "missing") notFound();
    return { error: "Enter the text to find, up to 200 characters." };
  }
  if ("samples" in result) {
    return { find, chapters: result.chapters, matches: result.matches, samples: result.samples };
  }
  revalidatePath(`/write/${novelId}/chapters`);
  const left = result.skipped ? ` ${result.skipped} left unchanged because a published chapter would become empty.` : "";
  return { done: `Replaced in ${result.chapters} ${result.chapters === 1 ? "chapter" : "chapters"}.${left}` };
}

export async function addGenreAction(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const result = await addGenre(await getDatabase(), user, {
    label: String(formData.get("label") ?? ""),
    labelMy: String(formData.get("labelMy") ?? ""),
  });
  if (!result.ok && (result.error === "label" || result.error === "duplicate")) {
    return { error: genreWriteError(result.error) };
  }
  if (!result.ok) forbidden();
  redirect("/write");
}

export async function updateGenreAction(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const result = await updateGenre(await getDatabase(), user, Number(formData.get("id")), {
    label: String(formData.get("label") ?? ""),
    labelMy: String(formData.get("labelMy") ?? ""),
  });
  if (!result.ok && result.error === "label") return { error: genreWriteError("label") };
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok) notFound();
  redirect("/write");
}

export async function deleteGenreAction(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const result = await deleteGenre(await getDatabase(), user, Number(formData.get("id")));
  if (!result.ok && result.error === "used") return { error: genreWriteError("used") };
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok) notFound();
  redirect("/write");
}

export async function addGlossaryAction(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const novelId = Number(formData.get("novelId"));
  const result = await addGlossaryTerm(await getDatabase(), user, novelId, {
    source: String(formData.get("source") ?? ""),
    burmese: String(formData.get("burmese") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
  if (!result.ok && (result.error === "term" || result.error === "duplicate")) {
    return { error: glossaryWriteError(result.error) };
  }
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok) notFound();
  redirect(`/write/${novelId}`);
}

export async function deleteGlossaryAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const novelId = Number(formData.get("novelId"));
  const result = await deleteGlossaryTerm(await getDatabase(), user, Number(formData.get("termId")));
  if (!result.ok && result.error === "forbidden") forbidden();
  if (!result.ok) notFound();
  redirect(`/write/${novelId}`);
}

export async function grabChapterAction(
  novelId: number,
  pageUrl: string,
): Promise<{ ok: true; title: string; body: string; notices: string[] } | { ok: false; error: string }> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  const result = await grabChapterSource(await getDatabase(), user, novelId, pageUrl, fetch);
  if (result.ok) return result;
  if (result.error === "forbidden") forbidden();
  if (result.error === "missing") notFound();
  return { ok: false, error: grabWriteError(result.error) };
}

export async function setPenNameAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (!canWrite(user.role)) forbidden();
  await setPenName(await getDatabase(), user.id, String(formData.get("name") ?? ""));
  redirect("/write");
}
