"use client";

import { useActionState } from "react";
import type { FormState } from "@/controllers/auth";
import type { PromotionRecord } from "@/services/credits/promotions";
import { savePromotionAction } from "@/controllers/admin/promotions";
import { Dropdown } from "@/components/dropdown";

export function PromotionForm({ promotion }: { promotion: PromotionRecord | null }) {
  const [state, action] = useActionState(savePromotionAction, null as FormState);
  return (
    <section className="panel promo-form" id="promotion-form">
      <h2>{promotion ? "Edit promotion" : "New promotion"}</h2>
      <form action={action}>
        {promotion ? <input type="hidden" name="id" value={promotion.id} /> : null}
        <div className="field">
          <label htmlFor="promo-name">Name</label>
          <input id="promo-name" name="name" defaultValue={promotion?.name ?? ""} placeholder="e.g. Weekend bonus" required />
        </div>
        <div className="field">
          <label htmlFor="promo-type">Type</label>
          <Dropdown
            id="promo-type"
            name="kind"
            defaultValue={promotion?.kind ?? "bonus"}
            options={[
              { value: "bonus", label: "Bonus credits" },
              { value: "free", label: "Free chapters" },
              { value: "code", label: "Promo code" },
            ]}
          />
        </div>
        <div className="field">
          <label htmlFor="promo-value">Value</label>
          <input id="promo-value" name="value" type="number" min={1} defaultValue={promotion?.value ?? ""} placeholder="e.g. 2" required />
        </div>
        <div className="field">
          <label htmlFor="promo-scope">Applies to</label>
          <Dropdown
            id="promo-scope"
            name="scope"
            defaultValue={promotion?.scope ?? "all"}
            options={[
              { value: "all", label: "All novels" },
              { value: "novel", label: "One novel…" },
            ]}
          />
        </div>
        <div className="split promo-window">
          <div className="field">
            <label htmlFor="promo-start">Starts</label>
            <input id="promo-start" name="startsOn" type="date" defaultValue={promotion?.startsOn ?? ""} />
          </div>
          <div className="field">
            <label htmlFor="promo-end">Ends</label>
            <input id="promo-end" name="endsOn" type="date" defaultValue={promotion?.endsOn ?? ""} />
          </div>
        </div>
        <label className="check">
          <input type="checkbox" role="switch" className="switch" name="active" value="true" defaultChecked={promotion?.active ?? true} /> Active
        </label>
        {state?.error ? <p className="error">{state.error}</p> : null}
        <button className="btn" type="submit">
          Save promotion
        </button>
      </form>
    </section>
  );
}
