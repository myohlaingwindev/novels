"use client";

import { useActionState } from "react";
import type { FormState } from "@/controllers/auth";
import { saveTranslationSettingsAction } from "@/controllers/admin/translation";
import { Dropdown } from "@/components/dropdown";

export function TranslationSettingsForm({
  model,
  batchSize,
  models,
}: {
  model: string;
  batchSize: number;
  models: { id: string; label: string }[];
}) {
  const [state, action] = useActionState(saveTranslationSettingsAction, null as FormState);
  return (
    <form action={action}>
      <div className="split">
        <div className="field">
          <label htmlFor="translation-model">Gemini model</label>
          <Dropdown
            id="translation-model"
            name="model"
            defaultValue={model}
            options={models.map((item) => ({ value: item.id, label: `${item.label} (${item.id})` }))}
          />
        </div>
        <div className="field">
          <label htmlFor="translation-batch">Chapters per run (1–10)</label>
          <input id="translation-batch" name="batchSize" type="number" min={1} max={10} defaultValue={batchSize} required />
        </div>
      </div>
      <p className="hint">
        Each run translates this many chapters for every novel that is switched on. Saving also lifts a pause after a used-up quota.
      </p>
      {state?.error ? <p className="error">{state.error}</p> : null}
      <button className="btn" type="submit">
        Save settings
      </button>
    </form>
  );
}
