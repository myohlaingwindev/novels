import { forbidden } from "next/navigation";
import { requireUser } from "@/services/auth/current";
import { getDatabase } from "@/db/client";
import { authorInitials, displayAuthor } from "@/services/reading/author";
import { AdminShell } from "../shell";
import { setAuthorAction } from "@/controllers/admin/users";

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

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string }> }) {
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
  return (
    <AdminShell current="users">
      <div className="admin-head">
        <h1>Users</h1>
        <p>Manage readers, authors and admins.</p>
      </div>
      <form className="admin-filters" method="get">
        <label className="sr" htmlFor="user-search">
          Search users
        </label>
        <div className="grow">
          <input id="user-search" name="q" type="search" defaultValue={q} placeholder="Search by name or email" />
        </div>
        <label className="sr" htmlFor="user-role">
          Filter by role
        </label>
        <div className="field">
          <select id="user-role" name="role" defaultValue={role}>
            <option value="">All roles</option>
            <option value="user">Reader</option>
            <option value="author">Author</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <button className="btn2" type="submit">
          Search
        </button>
      </form>
        <div className="user-table">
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
                {shown.map((account) => {
                  const name = displayAuthor(account);
                  return (
                    <tr key={account.id}>
                      <td>
                        <div className="user-cell">
                          <span className="avatar" aria-hidden="true">
                            {authorInitials(name)}
                          </span>
                          <span>
                            <b>{name}</b>
                            <small>{account.email}</small>
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={`role-tag role-${account.role}`}>{roleLabel(account.role)}</span>
                      </td>
                      <td>{account.role === "admin" ? "—" : account._count.novels}</td>
                      <td>{joinedLabel(account.createdAt)}</td>
                      <td>
                        {account.role === "admin" ? null : (
                          <form action={setAuthorAction}>
                            <input type="hidden" name="userId" value={String(account.id)} />
                            <input type="hidden" name="grant" value={account.role === "author" ? "false" : "true"} />
                            <button className="btn2" type="submit">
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
          <p className="table-foot">
            {shown.length} of {accounts.length} users
          </p>
      </div>
    </AdminShell>
  );
}
