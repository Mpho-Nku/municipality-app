"use client";
import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { APP_CONFIG } from "@/lib/config";

type IssueStatus = "open" | "in_progress" | "done";
type IssuePriority = "low" | "medium" | "high";

interface IssueUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
}

interface Issue {
  id: string;
  title: string;
  status: IssueStatus;
  priority: IssuePriority;
  assignedTo: IssueUser | null;
  createdBy: IssueUser | null;
  dueDate: string | null;
  createdAt: string;
}

interface StaffUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
}

interface Props {
  referenceNumber: string;
  staffUsers: StaffUser[];
}

const STATUS_CONFIG: Record<IssueStatus, { label: string; icon: string; next: IssueStatus; badgeClass: string }> = {
  open:        { label: "Open",        icon: "○", next: "in_progress", badgeClass: "bg-gray-100 text-gray-600 border border-gray-200" },
  in_progress: { label: "In progress", icon: "◑", next: "done",        badgeClass: "bg-blue-100 text-blue-700 border border-blue-200" },
  done:        { label: "Done",        icon: "●", next: "open",        badgeClass: "bg-green-100 text-green-700 border border-green-200" },
};

const PRIORITY_CONFIG: Record<IssuePriority, { label: string; dot: string }> = {
  low:    { label: "Low",    dot: "bg-gray-400" },
  medium: { label: "Medium", dot: "bg-amber-400" },
  high:   { label: "High",   dot: "bg-red-500" },
};

function getAdminToken() {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/admin_token=([^;]+)/);
  return match ? match[1] : "";
}

function Avatar({ user, size = 20 }: { user: IssueUser | StaffUser; size?: number }) {
  if (user.image) {
    return <Image src={user.image} alt="" width={size} height={size} className="rounded-full shrink-0 ring-1 ring-white" />;
  }
  return (
    <div
      className="rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.45 }}
    >
      {(user.name ?? user.email)[0].toUpperCase()}
    </div>
  );
}

function formatDue(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const daysDiff = Math.ceil((d.getTime() - now.getTime()) / 86400000);
  const label = d.toLocaleDateString("en-ZA", { dateStyle: "short" });
  if (daysDiff < 0) return { label, overdue: true };
  return { label, overdue: false };
}

export function IssueTracker({ referenceNumber, staffUsers }: Props) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState<IssuePriority>("medium");
  const [newAssignee, setNewAssignee] = useState("");
  const [newDue, setNewDue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const load = useCallback(() => {
    const token = getAdminToken();
    fetch(`/api/admin/reports/${referenceNumber}/issues`, {
      headers: { [APP_CONFIG.adminTokenHeader]: token },
    })
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data.issues)) setIssues(data.issues); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [referenceNumber]);

  useEffect(() => { load(); }, [load]);

  async function addIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setSubmitting(true);
    const token = getAdminToken();
    const res = await fetch(`/api/admin/reports/${referenceNumber}/issues`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        [APP_CONFIG.adminTokenHeader]: token,
      },
      body: JSON.stringify({
        title: newTitle.trim(),
        priority: newPriority,
        assignedToId: newAssignee || null,
        dueDate: newDue || null,
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      const { issue } = await res.json();
      setIssues((prev) => [...prev, issue]);
      setNewTitle("");
      setNewPriority("medium");
      setNewAssignee("");
      setNewDue("");
      setAdding(false);
    }
  }

  async function cycleStatus(issue: Issue) {
    setTogglingId(issue.id);
    const next = STATUS_CONFIG[issue.status].next;
    const token = getAdminToken();
    const res = await fetch(`/api/admin/reports/${referenceNumber}/issues/${issue.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        [APP_CONFIG.adminTokenHeader]: token,
      },
      body: JSON.stringify({ status: next }),
    });
    setTogglingId(null);
    if (res.ok) {
      const { issue: updated } = await res.json();
      setIssues((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    }
  }

  async function deleteIssue(id: string) {
    const token = getAdminToken();
    await fetch(`/api/admin/reports/${referenceNumber}/issues/${id}`, {
      method: "DELETE",
      headers: { [APP_CONFIG.adminTokenHeader]: token },
    });
    setIssues((prev) => prev.filter((i) => i.id !== id));
  }

  const done = issues.filter((i) => i.status === "done").length;
  const total = issues.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const open = issues.filter((i) => i.status !== "done");
  const completed = issues.filter((i) => i.status === "done");

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-gray-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 11l3 3L22 4" />
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
          </svg>
          <h3 className="text-sm font-semibold text-gray-900">Resolution tasks</h3>
          {total > 0 && (
            <span className="text-xs text-gray-400">{done}/{total}</span>
          )}
        </div>
        <button
          onClick={() => setAdding((v) => !v)}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
        >
          {adding ? "Cancel" : "+ Add task"}
        </button>
      </div>

      {/* Progress bar */}
      {total > 0 && (
        <div className="px-5 py-2 border-b border-gray-50">
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-gray-100 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full transition-all duration-500 ${pct === 100 ? "bg-green-500" : "bg-blue-500"}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-[10px] font-semibold text-gray-400 w-8 text-right">{pct}%</span>
          </div>
        </div>
      )}

      {/* Add form */}
      {adding && (
        <form onSubmit={addIssue} className="px-5 py-4 bg-blue-50/50 border-b border-gray-100 space-y-3">
          <input
            autoFocus
            type="text"
            placeholder="Task title…"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
            maxLength={200}
          />
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1">Priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as IssuePriority)}
                className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1">Assign to</label>
              <select
                value={newAssignee}
                onChange={(e) => setNewAssignee(e.target.value)}
                className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Unassigned</option>
                {staffUsers.map((u) => (
                  <option key={u.id} value={u.id}>{u.name ?? u.email}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1">Due date</label>
              <input
                type="date"
                value={newDue}
                onChange={(e) => setNewDue(e.target.value)}
                className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting || !newTitle.trim()}
              className="flex-1 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-40"
            >
              {submitting ? "Adding…" : "Add task"}
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="px-4 py-1.5 border border-gray-300 text-xs font-semibold text-gray-600 rounded-xl hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Issues list */}
      <div className="divide-y divide-gray-50">
        {loading && (
          <div className="px-5 py-6 text-center">
            <div className="w-4 h-4 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto" />
          </div>
        )}

        {!loading && total === 0 && !adding && (
          <div className="px-5 py-6 text-center">
            <p className="text-xs text-gray-400">No tasks yet. Add one to track what needs to be done.</p>
          </div>
        )}

        {/* Open / in-progress tasks */}
        {open.map((issue) => {
          const sc = STATUS_CONFIG[issue.status];
          const pc = PRIORITY_CONFIG[issue.priority];
          const due = issue.dueDate ? formatDue(issue.dueDate) : null;
          const isToggling = togglingId === issue.id;

          return (
            <div key={issue.id} className="flex items-start gap-3 px-5 py-3 group hover:bg-gray-50/50 transition-colors">
              {/* Status cycle button */}
              <button
                onClick={() => cycleStatus(issue)}
                disabled={isToggling}
                title={`Mark as ${STATUS_CONFIG[issue.status].next}`}
                className={`shrink-0 mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                  issue.status === "in_progress"
                    ? "border-blue-500 bg-blue-500/10 hover:bg-blue-500/20"
                    : "border-gray-300 hover:border-blue-400 hover:bg-blue-50"
                } disabled:opacity-40`}
              >
                {isToggling ? (
                  <div className="w-2 h-2 border border-gray-400 border-t-transparent rounded-full animate-spin" />
                ) : issue.status === "in_progress" ? (
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                ) : null}
              </button>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-800 leading-snug">{issue.title}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className={`inline-flex items-center gap-1 text-[10px] font-semibold ${sc.badgeClass} px-1.5 py-0.5 rounded-full`}>
                    {sc.label}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] text-gray-400">
                    <span className={`w-1.5 h-1.5 rounded-full ${pc.dot}`} />
                    {pc.label}
                  </span>
                  {issue.assignedTo && (
                    <span className="flex items-center gap-1 text-[10px] text-gray-500">
                      <Avatar user={issue.assignedTo} size={14} />
                      {issue.assignedTo.name ?? issue.assignedTo.email}
                    </span>
                  )}
                  {due && (
                    <span className={`text-[10px] font-medium ${due.overdue ? "text-red-600" : "text-gray-400"}`}>
                      {due.overdue ? "Overdue · " : "Due "}{due.label}
                    </span>
                  )}
                </div>
              </div>

              {/* Delete */}
              <button
                onClick={() => deleteIssue(issue.id)}
                className="shrink-0 opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-400 transition-all"
                title="Delete task"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14H6L5 6" />
                  <path d="M10 11v6M14 11v6" />
                </svg>
              </button>
            </div>
          );
        })}

        {/* Completed tasks */}
        {completed.length > 0 && (
          <details className="group/done">
            <summary className="flex items-center gap-2 px-5 py-2.5 cursor-pointer text-[10px] font-semibold text-gray-400 uppercase tracking-wide hover:text-gray-600 list-none select-none">
              <svg className="w-3 h-3 transition-transform group-open/done:rotate-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
              {completed.length} completed
            </summary>
            {completed.map((issue) => {
              const due = issue.dueDate ? formatDue(issue.dueDate) : null;
              return (
                <div key={issue.id} className="flex items-start gap-3 px-5 py-2.5 group hover:bg-gray-50/50 transition-colors">
                  <button
                    onClick={() => cycleStatus(issue)}
                    disabled={togglingId === issue.id}
                    title="Mark as open"
                    className="shrink-0 mt-0.5 w-5 h-5 rounded-full bg-green-500 border-2 border-green-500 flex items-center justify-center hover:bg-green-600 transition-colors disabled:opacity-40"
                  >
                    <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-400 line-through leading-snug">{issue.title}</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      {issue.assignedTo && (
                        <span className="flex items-center gap-1 text-[10px] text-gray-400">
                          <Avatar user={issue.assignedTo} size={14} />
                          {issue.assignedTo.name ?? issue.assignedTo.email}
                        </span>
                      )}
                      {due && (
                        <span className="text-[10px] text-gray-400">{due.label}</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteIssue(issue.id)}
                    className="shrink-0 opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-400 transition-all"
                    title="Delete task"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14H6L5 6" />
                      <path d="M10 11v6M14 11v6" />
                    </svg>
                  </button>
                </div>
              );
            })}
          </details>
        )}
      </div>
    </div>
  );
}
