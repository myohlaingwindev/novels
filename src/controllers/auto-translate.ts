import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDatabase } from "@/db/client";
import { sameToken } from "@/services/novels/incoming-chapter";
import { runAutoTranslate } from "@/services/translation/run";

// Called by the scheduled trigger in worker.ts, with the same token the translator uses to post chapters.
export async function autoTranslate(request: Request): Promise<Response> {
  const { env } = await getCloudflareContext({ async: true });
  const [scheme, token] = (request.headers.get("authorization") ?? "").split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token || !sameToken(env.PUBLISH_TOKEN ?? "", token)) {
    return Response.json({ error: "The publish token does not match." }, { status: 401 });
  }
  const summary = await runAutoTranslate(await getDatabase(), env.GEMINI_API_KEY ?? "");
  return Response.json(summary);
}
