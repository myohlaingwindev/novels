import Link from "next/link";
import { forbidden } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { adminDashboard } from "@/services/admin/dashboard";
import { CreditChart } from "./credit-chart";
import { AdminShell } from "./shell";

export const metadata = { title: "Dashboard – Novelle Admin" };

export default async function DashboardPage() {
  const user = await requireUser();
  if (user.role !== "admin") forbidden();
  const data = await adminDashboard(await getDatabase());
  const stats = [
    ["Total users", data.users],
    ["Published novels", data.publishedNovels],
    ["Credits issued today", data.creditsToday],
    ["Open reports", data.openReports],
  ] as const;
  const attention = [
    ["Reported reviews", data.reportedReviews, "/admin/reviews", "Review"],
    ["Promotions ending this week", data.promotionsEnding, "/admin/promotions", "View"],
  ] as const;
  return (
    <AdminShell current="dashboard">
      <div className="dash-head">
        <div className="admin-head">
          <h1>Dashboard</h1>
          <p>A quick look at how Novelle is doing today.</p>
        </div>
        <div className="dash-actions">
          <Link className="btn2" href="/admin/credits">
            Adjust credits
          </Link>
          <Link className="btn2" href="/admin/genres">
            Add genre
          </Link>
          <Link className="btn" href="/admin/promotions">
            New promotion
          </Link>
        </div>
      </div>
      <div className="stat-cards dash-stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <b>{value.toLocaleString("en-GB")}</b>
          </div>
        ))}
      </div>
      <section className="dash-card" aria-labelledby="attention">
        <h2 id="attention">Needs attention</h2>
        <ul className="attention-list">
          {attention.map(([label, count, href, action]) => (
            <li key={label}>
              <span>{label}</span>
              <span className={count > 0 ? "pill pill-warn" : "pill"}>{count}</span>
              <Link className="btn2" href={href} aria-label={`${action} ${label.toLowerCase()}`}>
                {action}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <CreditChart days={data.creditDays} />
      <section className="dash-card" aria-labelledby="top-novels">
        <h2 id="top-novels">Top novels this week</h2>
        {data.topNovels.length === 0 ? (
          <p className="card-meta">No one has read a chapter in the last seven days.</p>
        ) : (
          <table className="top-novels">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Novel</th>
                <th scope="col">Author</th>
                <th scope="col">Readers</th>
                <th scope="col">Rating</th>
              </tr>
            </thead>
            <tbody>
              {data.topNovels.map((novel, index) => {
                const rating = novel.rating === null ? "—" : novel.rating.toFixed(1);
                return (
                  <tr key={novel.id}>
                    <td className="top-rank">{index + 1}</td>
                    <td className="top-title">
                      <b>{novel.title}</b>
                      <small>
                        {novel.author} · {novel.readers} {novel.readers === 1 ? "reader" : "readers"} · ★ {rating}
                      </small>
                    </td>
                    <td className="top-extra">{novel.author}</td>
                    <td className="top-extra">{novel.readers}</td>
                    <td className="top-extra">{rating}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </AdminShell>
  );
}
