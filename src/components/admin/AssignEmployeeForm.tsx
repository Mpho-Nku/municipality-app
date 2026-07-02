"use client";
import { useState } from "react";
import Image from "next/image";
import { parseSkills, getSkillDef, skillMatchScore, DEPARTMENT_SKILLS } from "@/lib/skills";

function WorkerAvatar({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 rounded-full"
      aria-hidden
    >
      {/* Background */}
      <circle cx="18" cy="18" r="18" fill="#BFDBFE" />

      {/* Hard-hat dome */}
      <path
        d="M9 19 C9 11.5 13 8 18 8 C23 8 27 11.5 27 19"
        fill="#1D4ED8"
      />
      {/* Brim */}
      <rect x="7" y="18" width="22" height="3" rx="1.5" fill="#1D4ED8" />
      {/* Hat stripe */}
      <rect x="7" y="19.5" width="22" height="1" rx="0.5" fill="#3B82F6" />
      {/* Ventilation slot */}
      <rect x="15.5" y="11" width="5" height="1.5" rx="0.75" fill="#3B82F6" />

      {/* Head */}
      <circle cx="18" cy="24" r="4.5" fill="#93C5FD" />

      {/* Shoulders / torso */}
      <path
        d="M8 36 C8 29 12.5 27 18 27 C23.5 27 28 29 28 36 Z"
        fill="#1D4ED8"
      />
    </svg>
  );
}

interface StaffUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  department: string | null;
  skills: string | null;
  status: "available" | "scheduled";
  activeCount: number;
  onLeave?: boolean;
}

interface AssignedBy {
  id: string;
  name: string | null;
  email: string;
}

interface Props {
  referenceNumber: string;
  reportDepartment?: string;
  currentAssignee: StaffUser | null;
  assignedBy: AssignedBy | null;
  assignedAt: string | null;
  staffUsers: StaffUser[];
  reportCategory?: string;
}

interface Suggestion {
  staffId: string;
  staffName: string;
  reason: string;
}

function suggestAssignee(
  staff: StaffUser[],
  reportDepartment: string | undefined,
): Suggestion | null {
  // Never suggest someone who is on leave
  const eligible = staff.filter((u) => !u.onLeave);
  if (eligible.length === 0) return null;

  const scored = eligible.map((u) => {
    const skillScore = reportDepartment
      ? skillMatchScore(parseSkills(u.skills), reportDepartment)
      : 0;
    const deptMatch = !!reportDepartment && u.department === reportDepartment;
    const availBonus = u.status === "available" ? 0.5 : 0;
    const workloadPenalty = u.activeCount * 0.08;
    const total = (deptMatch ? 2 : 0) + skillScore + availBonus - workloadPenalty;
    return { u, total, skillScore, deptMatch };
  });

  scored.sort((a, b) => b.total - a.total);
  const top = scored[0];

  const parts: string[] = [];
  if (top.deptMatch) parts.push(`in ${top.u.department}`);
  if (top.skillScore >= 0.75) parts.push("best skill match");
  else if (top.skillScore >= 0.4) parts.push("good skill match");
  else if (top.skillScore > 0) parts.push("partial skill match");
  parts.push(top.u.status === "available" ? "currently available" : `${top.u.activeCount} active report${top.u.activeCount !== 1 ? "s" : ""}`);

  return {
    staffId: top.u.id,
    staffName: top.u.name ?? top.u.email,
    reason: parts.join(" · "),
  };
}

function matchLabel(score: number) {
  if (score >= 0.75) return { text: "Best match", color: "text-green-700 bg-green-100" };
  if (score >= 0.4) return { text: "Good match", color: "text-blue-700 bg-blue-100" };
  if (score > 0) return { text: "Partial match", color: "text-amber-700 bg-amber-100" };
  return null;
}

function StaffCard({ user, reportDepartment }: { user: StaffUser; reportDepartment?: string }) {
  const skills = parseSkills(user.skills);
  const deptSkills = reportDepartment ? (DEPARTMENT_SKILLS[reportDepartment] ?? []) : [];
  const matchedSkills = skills.filter((s) => deptSkills.some((d) => d.id === s));

  return (
    <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-xl border border-blue-100">
      {user.image ? (
        <Image src={user.image} alt="" width={36} height={36} className="rounded-full shrink-0" />
      ) : (
        <WorkerAvatar size={36} />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-semibold text-gray-900 text-sm">{user.name ?? user.email}</p>
          <StatusPill status={user.status} count={user.activeCount} />
        </div>
        <p className="text-xs text-gray-500">{user.department}</p>
        {matchedSkills.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {matchedSkills.map((sid) => {
              const def = getSkillDef(sid);
              if (!def) return null;
              return (
                <span key={sid} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-green-100 text-green-700 text-[10px] font-medium">
                  {def.icon} {def.label}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function AssignEmployeeForm({
  referenceNumber,
  reportDepartment,
  currentAssignee,
  assignedBy,
  assignedAt,
  staffUsers,
}: Props) {
  // Compute suggestion once at mount — pure function, no API call
  const [suggestion] = useState<Suggestion | null>(() =>
    suggestAssignee(staffUsers, reportDepartment)
  );

  const [selected, setSelected] = useState<string>(
    () => currentAssignee?.id ?? suggestion?.staffId ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [assignee, setAssignee] = useState<StaffUser | null>(currentAssignee);
  const [lastAssignedBy, setLastAssignedBy] = useState<AssignedBy | null>(assignedBy);
  const [lastAssignedAt, setLastAssignedAt] = useState<string | null>(assignedAt);

  // Sort: available first, then scheduled, then on leave — within each group by skill score desc
  const sorted = [...staffUsers].sort((a, b) => {
    if (a.onLeave !== b.onLeave) return a.onLeave ? 1 : -1;
    if (a.status !== b.status) return a.status === "available" ? -1 : 1;
    const scoreA = reportDepartment ? skillMatchScore(parseSkills(a.skills), reportDepartment) : 0;
    const scoreB = reportDepartment ? skillMatchScore(parseSkills(b.skills), reportDepartment) : 0;
    return scoreB - scoreA;
  });

  const available = sorted.filter((u) => !u.onLeave && u.status === "available");
  const scheduled = sorted.filter((u) => !u.onLeave && u.status === "scheduled");
  const onLeaveStaff = sorted.filter((u) => u.onLeave);

  async function handleAssign() {
    setSaving(true);
    setSaved(false);
    setError(null);

    const res = await fetch(`/api/admin/reports/${referenceNumber}/assign`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignedToId: selected || null }),
    });

    setSaving(false);
    if (res.ok) {
      const data = await res.json();
      const newAssignee = staffUsers.find((u) => u.id === selected) ?? null;
      setAssignee(data.assignedTo ? newAssignee : null);
      setLastAssignedBy(data.assignedBy ?? null);
      setLastAssignedAt(data.assignedAt ?? null);
      setSaved(true);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed to assign.");
    }
  }

  const selectedUser = staffUsers.find((u) => u.id === selected) ?? null;
  const selectedScore = selectedUser && reportDepartment
    ? skillMatchScore(parseSkills(selectedUser.skills), reportDepartment)
    : 0;
  const matchBadge = selectedUser ? matchLabel(selectedScore) : null;

  return (
    <div className="flex flex-col gap-4">

      {/* Current assignee */}
      {assignee ? (
        <StaffCard user={assignee} reportDepartment={reportDepartment} />
      ) : (
        <div className="p-3 bg-gray-50 rounded-xl border border-dashed border-gray-200 text-sm text-gray-400 text-center">
          No employee assigned yet
        </div>
      )}

      {/* Audit trail */}
      {lastAssignedBy && lastAssignedAt && (
        <p className="text-xs text-gray-500 flex items-center gap-1 flex-wrap">
          <span className="text-gray-400">Assigned by</span>
          <span className="font-medium text-gray-700">{lastAssignedBy.name ?? lastAssignedBy.email}</span>
          <span className="text-gray-400">on</span>
          <span className="font-medium text-gray-700">
            {new Date(lastAssignedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
          </span>
        </p>
      )}

      {/* Availability summary */}
      <div className={`grid gap-2 text-xs ${onLeaveStaff.length > 0 ? "grid-cols-3" : "grid-cols-2"}`}>
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-green-50 rounded-lg border border-green-100">
          <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
          <span className="text-green-700 font-medium">{available.length} available</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-50 rounded-lg border border-amber-100">
          <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
          <span className="text-amber-700 font-medium">{scheduled.length} scheduled</span>
        </div>
        {onLeaveStaff.length > 0 && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-50 rounded-lg border border-gray-200">
            <span className="text-sm leading-none">🏖</span>
            <span className="text-gray-500 font-medium">{onLeaveStaff.length} on leave</span>
          </div>
        )}
      </div>

      {/* Smart suggestion banner */}
      {suggestion && (
        <div className="rounded-xl border border-violet-200 bg-violet-50 overflow-hidden">
          <div className="flex items-start gap-2.5 px-3 py-2.5">
            <div className="w-5 h-5 rounded-full bg-violet-200 flex items-center justify-center shrink-0 mt-0.5">
              <svg className="w-3 h-3 text-violet-700" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L9.5 9.5 2 12l7.5 2.5L12 22l2.5-7.5L22 12l-7.5-2.5z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold text-violet-500 uppercase tracking-wider">Suggested</span>
                <span className="text-xs font-semibold text-violet-900">{suggestion.staffName}</span>
                {selected === suggestion.staffId && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-violet-200 text-violet-700 font-medium">selected</span>
                )}
              </div>
              <p className="text-[11px] text-violet-700 mt-0.5">{suggestion.reason}</p>
            </div>
            {selected !== suggestion.staffId && (
              <button
                type="button"
                onClick={() => { setSelected(suggestion.staffId); setSaved(false); }}
                className="shrink-0 text-[11px] font-semibold text-violet-600 hover:text-violet-800 bg-violet-100 hover:bg-violet-200 px-2 py-1 rounded-lg transition-colors"
              >
                Use
              </button>
            )}
          </div>
        </div>
      )}

      {/* Assign dropdown + button */}
      <div className="flex gap-2">
        <select
          value={selected}
          onChange={(e) => { setSelected(e.target.value); setSaved(false); }}
          className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="">— Unassigned —</option>
          {available.length > 0 && (
            <optgroup label="🟢 Available">
              {available.map((u) => {
                const score = reportDepartment ? skillMatchScore(parseSkills(u.skills), reportDepartment) : 0;
                const badge = matchLabel(score);
                const skillCount = parseSkills(u.skills).length;
                return (
                  <option key={u.id} value={u.id}>
                    {u.name ?? u.email} ({u.department}){badge ? ` · ${badge.text}` : ""}{skillCount > 0 ? ` · ${skillCount} skill${skillCount !== 1 ? "s" : ""}` : ""}
                  </option>
                );
              })}
            </optgroup>
          )}
          {scheduled.length > 0 && (
            <optgroup label="🟡 Scheduled">
              {scheduled.map((u) => {
                const score = reportDepartment ? skillMatchScore(parseSkills(u.skills), reportDepartment) : 0;
                const badge = matchLabel(score);
                return (
                  <option key={u.id} value={u.id}>
                    {u.name ?? u.email} ({u.department}) — {u.activeCount} active{badge ? ` · ${badge.text}` : ""}
                  </option>
                );
              })}
            </optgroup>
          )}
          {onLeaveStaff.length > 0 && (
            <optgroup label="🏖 On leave">
              {onLeaveStaff.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name ?? u.email} ({u.department}) — on leave
                </option>
              ))}
            </optgroup>
          )}
        </select>

        <button
          onClick={handleAssign}
          disabled={saving}
          className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-40"
        >
          {saving ? "Saving…" : "Assign"}
        </button>
      </div>

      {/* Skill match indicator for selected employee */}
      {selectedUser && reportDepartment && matchBadge && (
        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium ${matchBadge.color}`}>
          <span>★</span>
          {matchBadge.text} for {reportDepartment}
          {" — "}
          {parseSkills(selectedUser.skills).filter((s) =>
            (DEPARTMENT_SKILLS[reportDepartment] ?? []).some((d) => d.id === s)
          ).length} of {(DEPARTMENT_SKILLS[reportDepartment] ?? []).length} department skills
        </div>
      )}

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {saved && <p className="text-sm text-green-600 font-medium">Assigned ✓</p>}
    </div>
  );
}

function StatusPill({ status, count }: { status: "available" | "scheduled"; count: number }) {
  if (status === "available") {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-green-100 text-green-700 text-[10px] font-semibold">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
        Available
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-semibold">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
      {count} active
    </span>
  );
}
