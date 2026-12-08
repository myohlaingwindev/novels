"use client";

export function UserFilters({ q, role }: { q: string; role: string }) {
  return (
    <form className="admin-filters user-filters" method="get">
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
        <select id="user-role" name="role" defaultValue={role} onChange={(event) => event.target.form?.requestSubmit()}>
          <option value="">All roles</option>
          <option value="user">Reader</option>
          <option value="author">Author</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <button className="sr" type="submit">
        Search
      </button>
    </form>
  );
}
