import { forbidden } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { creditKindLabel, creditRules, listCreditEntries } from "@/services/credits/ledger";
import { getDatabase } from "@/db/client";
import { Pager } from "../pager";
import { AdminShell } from "../shell";
import { CreditForms } from "./forms";
import { HistoryFilters } from "./history-filters";

export const metadata = { title: "Credits – Novelle Admin" };

function when(createdAt: number) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(createdAt);
}

export default async function CreditsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kind?: string; page?: string }>;
}) {
  const user = await requireUser();
  if (user.role !== "admin") forbidden();
  const query = await searchParams;
  const q = query.q ?? "";
  const kind = query.kind ?? "";
  const db = await getDatabase();
  const rules = await creditRules(db);
  const history = await listCreditEntries(db, { email: q, kind, page: Number(query.page) || 1 });
  return (
    <AdminShell current="credits">
      <div className="admin-head">
        <h1>Credits</h1>
        <p>Set the credit rules and manage every reader’s balance.</p>
      </div>
      <CreditForms rules={rules} />
      <h2 className="admin-subhead">Credit history</h2>
      <HistoryFilters key={`${q}-${kind}`} q={q} kind={kind} />
      {history.rows.length === 0 ? (
        <p>{q || kind ? "No entries match." : "No credit history yet."}</p>
      ) : (
        <div className="user-table credit-table">
          <div className="user-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">User</th>
                  <th scope="col">Type</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Note</th>
                  <th scope="col">By</th>
                </tr>
              </thead>
              <tbody>
                {history.rows.map((row) => (
                  <tr key={row.id}>
                    <td className="entry-date">{when(row.createdAt)}</td>
                    <td className="entry-user">{row.email}</td>
                    <td className="entry-type">
                      <span className="pill">{creditKindLabel(row.kind)}</span>
                    </td>
                    <td className="entry-amount">
                      <b className={row.amount < 0 ? "minus" : "plus"}>
                        {row.amount > 0 ? `+${row.amount}` : `−${Math.abs(row.amount)}`}
                      </b>
                    </td>
                    <td className="entry-note">{row.note || "—"}</td>
                    <td className="entry-actor">
                      <span className="entry-by">By </span>
                      {row.actor}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <Pager
        page={history.page}
        pageSize={history.pageSize}
        total={history.total}
        path="/admin/credits"
        query={{ q, kind }}
        noun={history.total === 1 ? "entry" : "entries"}
      />
    </AdminShell>
  );
}
