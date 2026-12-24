"use client";

import { useMemo, useState } from "react";
import CreateUserForm from "@/components/CreateUserForm";
import Modal from "@/components/ui/Modal";
import ResetPasswordButton from "@/components/ResetPasswordButton";
import StatChip from "@/components/ui/StatChip";
import { setUserActiveAction } from "@/lib/actions/admin-users";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
  isAdmin: boolean;
  active: boolean;
};

export default function UsersListClient({
  insights, users }: {
  insights?: React.ReactNode; users: UserRow[] }) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [formOpen, setFormOpen] = useState(false);

  const roles = useMemo(() => ["All", ...Array.from(new Set(users.map((u) => u.roleLabel))).sort()], [users]);

  const stats = useMemo(() => {
    const active = users.filter((u) => u.active).length;
    const inactive = users.length - active;
    const admins = users.filter((u) => u.isAdmin).length;
    return { active, inactive, admins };
  }, [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "All" && u.roleLabel !== roleFilter) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, search, roleFilter]);

  return (
    <div className="flex-1 px-5 md:px-9 pt-4.5 md:pt-7 pb-7 md:pb-9 flex flex-col gap-3.5 md:gap-5 md:max-w-[1680px] md:w-full md:mx-auto">
      {/* Desktop header + toolbar */}
      <div className="hidden md:flex md:items-start md:justify-between md:gap-6 md:pr-10">
        <div>
          <div className="text-title font-bold text-fg tracking-tight">Users</div>
          <div className="text-body text-fg-muted mt-0.5">
            {users.length} accounts &middot; {stats.active} active
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 h-[38px] px-3 rounded-control bg-card border border-line w-[220px]">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-ink-400)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users…"
              className="border-none bg-transparent text-body text-fg flex-1 outline-none placeholder:text-ink-400 min-w-0"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-[38px] px-3 rounded-control bg-card border border-line text-body font-semibold text-fg-secondary cursor-pointer"
          >
            {roles.map((r) => (
              <option key={r} value={r}>
                {r === "All" ? "All roles" : r}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="flex items-center gap-1.5 h-[38px] px-4 rounded-control bg-action text-action-fg text-body font-semibold shadow-raise cursor-pointer"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add User
          </button>
        </div>
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Add User">
        <CreateUserForm />
      </Modal>

      {/* Mobile: always-visible create form (unchanged) */}
      <div className="md:hidden">
        <CreateUserForm />
      </div>

      {/* Desktop stat strip */}
      <div className="hidden md:flex md:gap-2.5">
        <StatChip label="Total accounts" value={users.length} />
        <StatChip label="Active" value={stats.active} dotColor="var(--color-ok-solid)" />
        <StatChip label="Inactive" value={stats.inactive} dotColor="var(--color-bad-solid)" />
        <StatChip label="Admins" value={stats.admins} />
      </div>

      {insights}

      {/* Mobile card feed (unchanged) */}
      <div className="flex flex-col gap-2 md:hidden">
        {users.map((u) => (
          <div key={u.id} className="bg-card border border-line rounded-card shadow-raise p-3.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-body font-semibold text-fg">
                {u.name} {!u.active && <span className="text-bad-fg font-normal">(inactive)</span>}
              </div>
              <div className="text-caption text-fg-muted mt-0.5">
                {u.email} · {u.roleLabel}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <ResetPasswordButton userId={u.id} />
              <form action={setUserActiveAction.bind(null, u.id, !u.active)}>
                <button type="submit" className={`text-caption font-semibold cursor-pointer ${u.active ? "text-bad-fg" : "text-ok-fg"}`}>
                  {u.active ? "Deactivate" : "Reactivate"}
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block bg-card border border-line rounded-card shadow-raise overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="border-b border-line-soft">
                <th className="text-caption font-semibold text-fg-muted uppercase tracking-wider py-2.5 px-4">Name</th>
                <th className="text-caption font-semibold text-fg-muted uppercase tracking-wider py-2.5 px-3">Email</th>
                <th className="text-caption font-semibold text-fg-muted uppercase tracking-wider py-2.5 px-3">Role</th>
                <th className="text-caption font-semibold text-fg-muted uppercase tracking-wider py-2.5 px-3">Status</th>
                <th className="text-caption font-semibold text-fg-muted uppercase tracking-wider py-2.5 px-3 pr-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id} className={`border-b border-line-soft last:border-b-0 hover:bg-sunken transition-colors ${!u.active ? "bg-bad-bg" : ""}`}>
                  <td className="py-2.5 px-4 text-body font-semibold text-fg">{u.name}</td>
                  <td className="py-2.5 px-3 text-body text-fg-muted">{u.email}</td>
                  <td className="py-2.5 px-3 text-body text-fg-muted">{u.roleLabel}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className="text-caption font-semibold px-2.5 py-1 rounded-full whitespace-nowrap"
                      style={{
                        background: u.active ? "var(--color-ok-bg)" : "var(--color-bad-bg)",
                        color: u.active ? "var(--color-ok-fg)" : "var(--color-bad-fg)",
                      }}
                    >
                      {u.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 pr-4">
                    <div className="flex items-center gap-3">
                      <ResetPasswordButton userId={u.id} />
                      <form action={setUserActiveAction.bind(null, u.id, !u.active)}>
                        <button type="submit" className={`text-caption font-semibold cursor-pointer ${u.active ? "text-bad-fg" : "text-ok-fg"}`}>
                          {u.active ? "Deactivate" : "Reactivate"}
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-label text-fg-muted">
                    No users match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
