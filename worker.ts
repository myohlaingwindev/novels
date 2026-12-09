// The site's Worker. Web requests go to the app built by OpenNext. Every 10 minutes (see "triggers" in
// wrangler.jsonc) the same app is asked to translate the next chapters, so the job runs inside the app
// with its normal database and settings.
// @ts-ignore The file is made by `opennextjs-cloudflare build`.
import handler from "./.open-next/worker.js";

// @ts-ignore The file is made by `opennextjs-cloudflare build`.
export { BucketCachePurge, DOQueueHandler, DOShardedTagCache } from "./.open-next/worker.js";

type Env = { PUBLISH_TOKEN?: string } & Record<string, unknown>;

export default {
  fetch: handler.fetch,
  async scheduled(_event: unknown, env: Env, ctx: unknown) {
    const request = new Request("https://novels.internal/api/auto-translate", {
      method: "POST",
      headers: { authorization: `Bearer ${env.PUBLISH_TOKEN ?? ""}` },
    });
    const response = await handler.fetch(request, env, ctx);
    console.log("auto translate", response.status, await response.text());
  },
};
