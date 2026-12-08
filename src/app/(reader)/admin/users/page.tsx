import { forbidden } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { authorInitials, displayAuthor } from "@/services/reading/author";
import { coverColor } from "@/services/reading/cover";
import { Pager } from "../pager";
import { AdminShell } from "../shell";
import { UserFilters } from "./user-filters";
import { setAuthorAction } from "@/controllers/admin/users";

const pageSize = 10;

function roleLabel(role: string) {
  if (role === "author") return "Author";
  if (role === "admin") return "Admin";
  return "Reader";
}

function joinedLabel(createdAt: bigint) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(Number(createdAt));
}

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; page?: string }> }) {
  const user = await requireUser();
  if (user.role !== "admin") forbidden();
  const db = await getDatabase();
  const accounts = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { novels: true } } },
  });
  const query = await searchParams;
  const q = query.q?.trim() ?? "";
  const role = query.role === "user" || query.role === "author" || query.role === "admin" ? query.role : "";
  const needle = q.toLowerCase();
  const shown = accounts.filter(
    (account) =>
      (!role || account.role === role) &&
      (!needle || [displayAuthor(account), account.email].some((value) => value.toLowerCase().includes(needle))),
  );
  const requested = Number(query.page);
  const pages = Math.max(1, Math.ceil(shown.length / pageSize));
  const page = Number.isInteger(requested) ? Math.min(Math.max(requested, 1), pages) : 1;
  const filters: Record<string, string> = {};
  if (q) filters.q = q;
  if (role) filters.role = role;
  return (
    <AdminShell current="users">
      <div className="admin-head">
        <h1>Users</h1>
        <p>Manage readers, authors and admins.</p>
      </div>
      <UserFilters key={`${q}-${role}`} q={q} role={role} />
      {shown.length === 0 ? (
        <p>No users match.</p>
      ) : (
        <div className="user-table account-table">
          <div className="user-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">User</th>
                  <th scope="col">Role</th>
                  <th scope="col">Novels</th>
                  <th scope="col">Joined</th>
                  <th scope="col">
                    <span className="sr">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.slice((page - 1) * pageSize, page * pageSize).map((account) => {
                  const name = displayAuthor(account);
                  const novelCount = account.role === "admin" ? "—" : account._count.novels;
                  const joined = joinedLabel(account.createdAt);
                  return (
                    <tr key={account.id}>
                      <td className="account-user">
                        <div className="user-cell">
                          <span className="avatar" aria-hidden="true" style={{ background: coverColor(account.email) }}>
                            {authorInitials(name)}
                          </span>
                          <span>
                            <b>{name}</b>
                            <small>{account.email}</small>
                          </span>
                        </div>
                      </td>
                      <td className="account-role">
                        <span className={`role-tag role-${account.role}`}>{roleLabel(account.role)}</span>
                        <span className="account-meta">
                          Novels: {novelCount} · Joined {joined}
                        </span>
                      </td>
                      <td className="account-extra">{novelCount}</td>
                      <td className="account-extra">{joined}</td>
                      <td className="account-action">
                        {account.role === "admin" ? null : (
                          <form action={setAuthorAction}>
                            <input type="hidden" name="userId" value={String(account.id)} />
                            <input type="hidden" name="grant" value={account.role === "author" ? "false" : "true"} />
                            <button
                              className="btn2"
                              type="submit"
                              aria-label={`${account.role === "author" ? "Revoke" : "Grant"} author for ${name}`}
                            >
                              {account.role === "author" ? "Revoke author" : "Grant author"}
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <Pager
        page={page}
        pageSize={pageSize}
        total={shown.length}
        path="/admin/users"
        query={filters}
        noun={shown.length === 1 ? "user" : "users"}
      />
    </AdminShell>
  );
}
