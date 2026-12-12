"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle, Prohibit, Shield, UserPlus } from "@phosphor-icons/react";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { RoleName, UserProfile } from "@/types/auth";

export function UserManagementPanel() {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [empId, setEmpId] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<RoleName>("ward_engineer");
  const [wardId, setWardId] = useState("ward-01");
  const [teamId, setTeamId] = useState("");
  const [password, setPassword] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.listUsers();
      setUsers(res.users);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "system_admin") {
      void loadUsers();
    }
  }, [loadUsers, user?.role]);

  if (user?.role !== "system_admin") {
    return null;
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiClient.createUser({
        employee_id: empId,
        email,
        full_name: fullName,
        role,
        password,
        assigned_ward_id: role === "ward_engineer" || role === "field_crew" ? wardId || null : null,
        assigned_team_id: role === "field_crew" ? teamId || "team-alpha" : null,
      });
      setEmpId("");
      setEmail("");
      setFullName("");
      setPassword("");
      setShowForm(false);
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to create user.");
    }
  };

  const toggleActive = async (target: UserProfile) => {
    setError(null);
    try {
      await apiClient.updateUser(target.id, { is_active: !target.is_active });
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Unable to update user.");
    }
  };

  return (
    <section aria-labelledby="users-admin-heading" className="aqua-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="users-admin-heading" className="text-base font-semibold tracking-tight flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#00D4FF]" />
            9 · System Administrator — User &amp; Role Management
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Provision municipal operator accounts and manage role/ward access scopes (Admin Only)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E90FF]/20 hover:bg-[#1E90FF]/35 border border-[#00D4FF]/40 px-3.5 py-2 text-xs font-semibold text-[#00D4FF]"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>{showForm ? "Cancel" : "Provision User"}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-[#FF5A5F]/15 border border-[#FF5A5F]/40 px-3 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 rounded-2xl bg-[#08101E] border border-sky-400/20 p-4 text-xs"
        >
          <input
            id="provision-employee-id"
            name="employeeId"
            aria-label="Employee ID"
            required
            placeholder="Employee ID (e.g. AS-WRD-003)"
            value={empId}
            onChange={(e) => setEmpId(e.target.value)}
            className="rounded-lg bg-[#0B1220] border border-sky-400/20 px-3 py-2 text-white"
          />
          <input
            id="provision-email"
            name="email"
            aria-label="Email address"
            required
            type="email"
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg bg-[#0B1220] border border-sky-400/20 px-3 py-2 text-white"
          />
          <input
            id="provision-full-name"
            name="fullName"
            aria-label="Full Name"
            required
            autoComplete="name"
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="rounded-lg bg-[#0B1220] border border-sky-400/20 px-3 py-2 text-white"
          />
          <select
            id="provision-role"
            name="role"
            aria-label="Account Role"
            value={role}
            onChange={(e) => setRole(e.target.value as RoleName)}
            className="rounded-lg bg-[#0B1220] border border-sky-400/20 px-3 py-2 text-white"
          >
            <option value="city_engineer">City Engineer</option>
            <option value="ward_engineer">Ward Engineer</option>
            <option value="field_crew">Field Repair Crew</option>
            <option value="system_admin">System Administrator</option>
          </select>
          <input
            id="provision-ward-id"
            name="wardId"
            aria-label="Assigned Ward ID"
            placeholder="Assigned Ward ID (e.g. ward-01)"
            value={wardId}
            onChange={(e) => setWardId(e.target.value)}
            disabled={role === "system_admin" || role === "city_engineer"}
            className="rounded-lg bg-[#0B1220] border border-sky-400/20 px-3 py-2 text-white disabled:opacity-40"
          />
          <input
            id="provision-password"
            name="password"
            aria-label="Initial Password"
            required
            type="password"
            autoComplete="new-password"
            minLength={8}
            placeholder="Initial Password (min 8 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg bg-[#0B1220] border border-sky-400/20 px-3 py-2 text-white"
          />
          {role === "field_crew" && (
            <input
              id="provision-team-id"
              name="teamId"
              aria-label="Assigned Team ID"
              placeholder="Assigned Team ID (e.g. team-alpha)"
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
              className="rounded-lg bg-[#0B1220] border border-sky-400/20 px-3 py-2 text-white"
            />
          )}
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-[#1E90FF] hover:bg-[#00A8FF] px-4 py-2 font-semibold text-white"
            >
              Create Account
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-24 animate-pulse rounded-xl bg-[#08101E]" />
      ) : (
        <div className="responsive-table-wrap rounded-xl border border-sky-400/15">
          <table className="responsive-table text-xs">
            <thead>
              <tr className="text-left text-slate-400">
                <th className="px-3 py-2.5">Employee ID</th>
                <th className="px-3 py-2.5">Name / Email</th>
                <th className="px-3 py-2.5">Role</th>
                <th className="px-3 py-2.5">Scope</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/10">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-[#0B2A4A]/35">
                  <td className="px-3 py-2.5 font-mono text-[#00D4FF]" data-label="Employee ID">
                    {u.employee_id}
                  </td>
                  <td className="px-3 py-2.5" data-label="User">
                    <div className="font-semibold text-white">{u.full_name}</div>
                    <div className="text-[11px] text-slate-400">{u.email}</div>
                  </td>
                  <td className="px-3 py-2.5" data-label="Role">
                    <span className="rounded-full bg-[#1E90FF]/15 border border-[#1E90FF]/35 px-2.5 py-0.5 text-[11px] font-medium text-sky-200">
                      {u.role_label}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-300" data-label="Scope">
                    {u.assigned_team_id
                      ? `${u.assigned_ward_id} / ${u.assigned_team_id}`
                      : u.assigned_ward_id ?? "City-Wide"}
                  </td>
                  <td className="px-3 py-2.5" data-label="Status">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                        u.is_active ? "text-[#22C55E]" : "text-[#FF5A5F]"
                      }`}
                    >
                      {u.is_active ? (
                        <CheckCircle className="w-3.5 h-3.5" />
                      ) : (
                        <Prohibit className="w-3.5 h-3.5" />
                      )}
                      {u.is_active ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right" data-label="Action">
                    {u.id !== user.id && (
                      <button
                        type="button"
                        onClick={() => void toggleActive(u)}
                        className="rounded-lg border border-sky-400/25 px-2.5 py-1 text-[11px] text-slate-200 hover:border-[#00D4FF]"
                      >
                        {u.is_active ? "Deactivate" : "Reactivate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
