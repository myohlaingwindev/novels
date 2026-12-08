"use client";

import { setPromotionActiveAction } from "@/controllers/admin/promotions";

export function ActiveToggle({ id, name, active }: { id: number; name: string; active: boolean }) {
  return (
    <form className="promo-toggle" action={setPromotionActiveAction}>
      <input type="hidden" name="id" value={id} />
      <label className="check">
        <input
          key={String(active)}
          type="checkbox"
          role="switch"
          className="switch"
          name="active"
          value="true"
          defaultChecked={active}
          aria-label={`Active: ${name}`}
          onChange={(event) => event.target.form?.requestSubmit()}
        />
        Active
      </label>
    </form>
  );
}
