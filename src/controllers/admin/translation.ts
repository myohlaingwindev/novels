"use server";

import { forbidden } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/controllers/auth";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { saveTranslationSettings, setAutoTranslate } from "@/services/translation/settings";

export async function saveTranslationSettingsAction(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "admin") forbidden();
  const result = await saveTranslationSettings(await getDatabase(), {
    model: String(formData.get("model") ?? ""),
    batchSize: Number(formData.get("batchSize")),
  });
  if (!result.ok) {
    return { error: result.error === "model" ? "Choose a model." : "Chapters per run must be a whole number from 1 to 10." };
  }
  revalidatePath("/admin/translation");
  return null;
}

export async function toggleAutoTranslateAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (user.role !== "admin") forbidden();
  await setAutoTranslate(await getDatabase(), Number(formData.get("novelId")), formData.get("on") === "true");
  revalidatePath("/admin/translation");
}
