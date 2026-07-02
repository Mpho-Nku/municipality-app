"use client";
import { useState } from "react";
import Image from "next/image";
import { APP_CONFIG } from "@/lib/config";
import { DEPARTMENT_SKILLS, parseSkills, serializeSkills } from "@/lib/skills";

interface User {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: string;
  department: string | null;
  skills: string | null;
}

interface Props {
  user: User;
  departments: string[];
  adminToken: string;
  activeCount: number;
  onLeave: boolean;
  leaveTo: string | null;
  layout?: "row" | "card";
}

const ROLE_LABELS: Record<string, string> = {
  user: "Citizen",
  staff: "Staff",
  admin: "Admin",
};

export function StaffEditor({ user, departments, adminToken, activeCount, onLeave: initialOnLeave, leaveTo: initialLeaveTo, layout = "row" }: Props) {
  const [role, setRole] = useState(user.role);
  const [department, setDepartment] = useState(user.department ?? "");
  const [selectedSkills, setSelectedSkills] = useState<string[]>(parseSkills(user.skills));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSkills, setShowSkills] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [onLeave, setOnLeave] = useState(initialOnLeave);
  const [leaveTo] = useState(initialLeaveTo);
  const [togglingLeave, setTogglingLeave] = useState(false);

  const availableSkills = DEPARTMENT_SKILLS[department] ?? [];

  function toggleSkill(skillId: string) {
    setSelectedSkills((prev) =>
      prev.includes(skillId) ? prev.filter((s) => s !== skillId) : [...prev, skillId]
    );
    setSaved(false);
  }

  function handleDepartmentChange(dept: string) {
    setDepartment(dept);
    const deptSkillIds = (DEPARTMENT_SKILLS[dept] ?? []).map((s) => s.id);
    setSelectedSkills((prev) => prev.filter((s) => deptSkillIds.includes(s)));
    setSaved(false);
  }

  async function removeStaff() {
    setRemoving(true);
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        [APP_CONFIG.adminTokenHeader]: adminToken,
      },
      body: JSON.stringify({ role: "user", department: null, skills: [] }),
    });
    setRemoving(false);
    if (res.ok) {
      setRemoved(true);
      setRole("user");
      setDepartment("");
      setSelectedSkills([]);
      setConfirmRemove(false);
    } else {
      setError("Failed to remove staff.");
      setConfirmRemove(false);
    }
  }

  async function toggleLeave() {
    setTogglingLeave(true);
    const method = onLeave ? "DELETE" : "POST";
    const res = await fetch(`/api/admin/users/${user.id}/leave`, {
      method,
      headers: { [APP_CONFIG.adminTokenHeader]: adminToken },
    });
    setTogglingLeave(false);
    if (res.ok) setOnLeave(!onLeave);
  }

  async function save() {
    setSaving(true);
    setSaved(false);
    setError(null);

    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        [APP_CONFIG.adminTokenHeader]: adminToken,
      },
      body: JSON.stringify({
        role,
        department: department || null,
        skills: selectedSkills,
      }),
    });

    setSaving(false);
    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } else {
      setError("Failed to save.");
    }
  }

  const isDirty =
    role !== user.role ||
    (department || null) !== user.department ||
    serializeSkills(selectedSkills) !== (user.skills ?? "[]");

  const canHaveSkills = role === "staff" || role === "admin";

  function workloadBadge() {
    if (role === "user") return <span className="text-xs text-gray-400">—</span>;
    if (onLeave) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold">
          🏖 On leave{leaveTo ? ` · ${new Date(leaveTo).toLocaleDateString("en-ZA", { dateStyle: "short" })}` : ""}
        </span>
      );
    }
    if (activeCount === 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500" />Available
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />{activeCount} active
      </span>
    );
  }

  function skillsPanel() {
    return (
      <div className="flex flex-wrap gap-2">
        {availableSkills.map((skill) => {
          const active = selectedSkills.includes(skill.id);
          return (
            <button
              key={skill.id}
              onClick={() => toggleSkill(skill.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                active
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "bg-white border-gray-200 text-gray-700 hover:border-blue-300 hover:text-blue-700"
              }`}
            >
              <span>{skill.icon}</span>
              {skill.label}
              {active && <span className="ml-0.5 text-blue-200">✓</span>}
            </button>
          );
        })}
      </div>
    );
  }

  function actionButtons() {
    return (
      <div className="flex items-center gap-2 flex-wrap">
        {canHaveSkills && department && availableSkills.length > 0 && (
          <button
            onClick={() => setShowSkills((v) => !v)}
            className="px-2.5 py-1.5 border border-blue-200 text-blue-600 rounded-lg text-xs font-semibold hover:bg-blue-50 transition-colors"
          >
            {showSkills ? "Hide skills" : `Skills${selectedSkills.length > 0 ? ` (${selectedSkills.length})` : ""}`}
          </button>
        )}
        <button
          onClick={save}
          disabled={saving || !isDirty}
          className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors disabled:opacity-40"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        {(user.role === "staff" || user.role === "admin") && !removed && (
          confirmRemove ? (
            <div className="flex flex-col gap-1">
              <span className="text-xs text-red-600 font-medium">Remove staff?</span>
              <div className="flex gap-1">
                <button
                  onClick={removeStaff}
                  disabled={removing}
                  className="px-2 py-1 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 disabled:opacity-40"
                >
                  {removing ? "…" : "Yes"}
                </button>
                <button
                  onClick={() => setConfirmRemove(false)}
                  className="px-2 py-1 border border-gray-300 text-gray-600 rounded-lg text-xs font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setConfirmRemove(true)}
              className="px-2.5 py-1.5 border border-red-200 text-red-600 rounded-lg text-xs font-semibold hover:bg-red-50 transition-colors whitespace-nowrap"
            >
              Remove
            </button>
          )
        )}
        {removed && <span className="text-xs text-gray-400 font-medium">Removed</span>}
        {saved && <span className="text-xs text-green-600 font-medium">Saved ✓</span>}
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>
    );
  }

  if (layout === "card") {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
        {/* Avatar + name */}
        <div className="flex items-center gap-3">
          {user.image ? (
            <Image src={user.image} alt="" width={36} height={36} className="rounded-full shrink-0" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-gray-200 shrink-0 flex items-center justify-center text-gray-500 text-sm font-bold">
              {(user.name ?? user.email)[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-gray-900 text-sm truncate">{user.name ?? "—"}</p>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>
          <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full ${role === "admin" ? "bg-blue-100 text-blue-700" : role === "staff" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
            {ROLE_LABELS[role]}
          </span>
        </div>

        {/* Role + Department */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => { setRole(e.target.value); setSaved(false); }}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {Object.entries(ROLE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Department</label>
            <select
              value={department}
              onChange={(e) => handleDepartmentChange(e.target.value)}
              disabled={role === "user"}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-40"
            >
              <option value="">— none —</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Workload + leave toggle */}
        {role !== "user" && (
          <div className="flex items-center gap-3 flex-wrap">
            {workloadBadge()}
            <button
              onClick={toggleLeave}
              disabled={togglingLeave}
              className="text-[10px] text-gray-400 hover:text-gray-700 underline underline-offset-2 transition-colors disabled:opacity-40"
            >
              {togglingLeave ? "…" : onLeave ? "Mark available" : "Set on leave"}
            </button>
          </div>
        )}

        {/* Actions */}
        {actionButtons()}

        {/* Skills panel */}
        {showSkills && canHaveSkills && department && (
          <div className="border-t border-gray-100 pt-3">
            <p className="text-xs font-semibold text-gray-600 mb-2">
              Skills for {department}
              <span className="ml-1 text-gray-400 font-normal">— select all that apply</span>
            </p>
            {skillsPanel()}
          </div>
        )}
      </div>
    );
  }

  // Row layout (desktop table)
  return (
    <>
      <tr className="hover:bg-gray-50">
        {/* User */}
        <td className="px-4 py-3">
          <div className="flex items-center gap-3">
            {user.image ? (
              <Image src={user.image} alt="" width={32} height={32} className="rounded-full shrink-0" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gray-200 shrink-0 flex items-center justify-center text-gray-500 text-xs font-bold">
                {(user.name ?? user.email)[0].toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-medium text-gray-900 truncate">{user.name ?? "—"}</p>
              <p className="text-xs text-gray-500 truncate">{user.email}</p>
              {selectedSkills.length > 0 && canHaveSkills && (
                <p className="text-[10px] text-blue-600 mt-0.5">{selectedSkills.length} skill{selectedSkills.length !== 1 ? "s" : ""}</p>
              )}
            </div>
          </div>
        </td>

        {/* Role */}
        <td className="px-4 py-3">
          <select
            value={role}
            onChange={(e) => { setRole(e.target.value); setSaved(false); }}
            className="px-2 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {Object.entries(ROLE_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </td>

        {/* Department */}
        <td className="px-4 py-3">
          <select
            value={department}
            onChange={(e) => handleDepartmentChange(e.target.value)}
            disabled={role === "user"}
            className="px-2 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-40"
          >
            <option value="">— none —</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </td>

        {/* Workload + leave */}
        <td className="px-4 py-3">
          {role === "user" ? (
            <span className="text-xs text-gray-400">—</span>
          ) : (
            <div className="flex flex-col gap-1.5">
              {workloadBadge()}
              <button
                onClick={toggleLeave}
                disabled={togglingLeave}
                className="text-[10px] text-gray-400 hover:text-gray-700 underline underline-offset-2 transition-colors disabled:opacity-40 text-left"
              >
                {togglingLeave ? "…" : onLeave ? "Mark available" : "Set on leave"}
              </button>
            </div>
          )}
        </td>

        {/* Skills toggle + Actions */}
        <td className="px-4 py-3">
          {actionButtons()}
        </td>
      </tr>

      {/* Skills panel row */}
      {showSkills && canHaveSkills && department && (
        <tr className="bg-blue-50/40">
          <td colSpan={5} className="px-6 py-3">
            <p className="text-xs font-semibold text-gray-600 mb-2">
              Skills for {department}
              <span className="ml-1 text-gray-400 font-normal">— select all that apply</span>
            </p>
            {skillsPanel()}
          </td>
        </tr>
      )}
    </>
  );
}
