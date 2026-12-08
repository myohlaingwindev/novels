"use client";

import { Dropdown } from "@/components/dropdown";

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
        <Dropdown
          id="user-role"
          name="role"
          defaultValue={role}
          submitOnChange
          options={[
            { value: "", label: "All roles" },
            { value: "user", label: "Reader" },
            { value: "author", label: "Author" },
            { value: "admin", label: "Admin" },
          ]}
        />
      </div>
      <button className="sr" type="submit">
        Search
      </button>
    </form>
  );
}
