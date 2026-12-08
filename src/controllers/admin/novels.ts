"use server";

import { forbidden, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { setNovelBlocked } from "@/services/novels/admin";

export async function setNovelBlockedAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (user.role !== "admin") forbidden();
  const blocked = String(formData.get("blocked")) === "true";
  const result = await setNovelBlocked(await getDatabase(), user, Number(formData.get("novelId")), blocked);
  if (!result.ok && result.error === "forbidden") forbidden();
  revalidatePath("/");
  const params = new URLSearchParams();
  for (const name of ["q", "status", "genre", "page"]) {
    const value = String(formData.get(name) ?? "");
    if (value) params.set(name, value);
  }
  const search = params.toString();
  redirect(search ? `/admin/novels?${search}` : "/admin/novels");
}
