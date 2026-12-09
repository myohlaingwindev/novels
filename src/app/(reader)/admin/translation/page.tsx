import { forbidden } from "next/navigation";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { listGeminiModels } from "@/services/translation/gemini";
import { getTranslationSettings, translationOverview } from "@/services/translation/settings";
import { toggleAutoTranslateAction } from "@/controllers/admin/translation";
import { AdminShell } from "../shell";
import { TranslationSettingsForm } from "./settings-form";

export const metadata = { title: "Auto translate – Novelle Admin" };

function when(time: number) {
  return `${new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(time)} UTC`;
}

export default async function TranslationAdminPage() {
  const user = await requireUser();
  if (user.role !== "admin") forbidden();
  const db = await getDatabase();
  const { env } = await getCloudflareContext({ async: true });
  const hasKey = Boolean(env.GEMINI_API_KEY?.trim());
  const [settings, rows, listed] = await Promise.all([
    getTranslationSettings(db),
    translationOverview(db),
    listGeminiModels(env.GEMINI_API_KEY ?? ""),
  ]);
  // The saved model stays choosable even when Google's list could not be read.
  const models = [...(listed ?? [])];
  if (!models.some((item) => item.id === settings.model)) models.unshift({ id: settings.model, label: settings.model });
  const paused = settings.pausedUntil > Date.now();
  const on = rows.filter((row) => row.enabled).length;
  return (
    <AdminShell current="translation">
      <div className="admin-head">
        <h1>Auto translate</h1>
        <p>
          Every 10 minutes the site translates the next chapters that have English but no Burmese, for each novel switched on.
          Chapters keep their draft or published state.
        </p>
      </div>
      {!hasKey ? (
        <p className="notice" role="status">
          The Gemini key is not set on the site, so nothing is translated. Add it with <code>npx wrangler secret put GEMINI_API_KEY</code>.
        </p>
      ) : null}
      {paused ? (
        <p className="notice" role="status">
          Paused until {when(settings.pausedUntil)} because Gemini said the quota is used up. Saving the settings below starts it again.
        </p>
      ) : null}
      {hasKey && listed === null ? (
        <p className="notice" role="status">Google’s model list could not be read, so only the saved model is shown.</p>
      ) : null}
      <section className="panel">
        <h2>Settings</h2>
        <TranslationSettingsForm model={settings.model} batchSize={settings.batchSize} models={models} />
      </section>
      <h2 className="admin-subhead">
        Novels · {on} switched on
      </h2>
      {rows.length === 0 ? (
        <p>No novels yet.</p>
      ) : (
        <div className="user-table">
          <div className="user-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Novel</th>
                  <th scope="col">Translated</th>
                  <th scope="col">Waiting</th>
                  <th scope="col">Last run</th>
                  <th scope="col">Auto translate</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <b>{row.title}</b>
                      {row.error ? <p className="error">{row.error}</p> : null}
                    </td>
                    <td>
                      {row.translated} / {row.total}
                    </td>
                    <td>{row.pending}</td>
                    <td>{row.ranAt ? when(row.ranAt) : "—"}</td>
                    <td>
                      <form action={toggleAutoTranslateAction}>
                        <input type="hidden" name="novelId" value={row.id} />
                        <input type="hidden" name="on" value={row.enabled ? "false" : "true"} />
                        <button className={row.enabled ? "btn2" : "btn"} type="submit" aria-pressed={row.enabled}>
                          {row.enabled ? "On · turn off" : "Turn on"}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
