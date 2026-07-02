"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { APP_CONFIG } from "@/lib/config";

interface Meeting {
  id: string;
  title: string;
  type: string;
  description: string;
  location: string | null;
  virtualLink: string | null;
  agenda: string | null;
  startsAt: string;
  durationMinutes: number | null;
  status: "upcoming" | "cancelled" | "completed";
}

const TYPE_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  council_meeting:   { label: "Council Meeting",    icon: "🏛️", color: "bg-blue-100 text-blue-700" },
  public_hearing:    { label: "Public Hearing",     icon: "⚖️", color: "bg-purple-100 text-purple-700" },
  community_forum:   { label: "Community Forum",    icon: "👥", color: "bg-green-100 text-green-700" },
  budget_discussion: { label: "Budget Discussion",  icon: "💰", color: "bg-amber-100 text-amber-700" },
  town_hall:         { label: "Town Hall",          icon: "🏟️", color: "bg-teal-100 text-teal-700" },
  planning_session:  { label: "Planning Session",   icon: "📋", color: "bg-indigo-100 text-indigo-700" },
  other:             { label: "Other",              icon: "📅", color: "bg-gray-100 text-gray-600" },
};

const TYPE_OPTIONS = Object.entries(TYPE_CONFIG).map(([value, cfg]) => ({ value, label: `${cfg.icon} ${cfg.label}` }));

function getAdminToken() {
  const match = document.cookie.match(/admin_token=([^;]+)/);
  return match ? match[1] : "";
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("en-ZA", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function AdminMeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emptyForm = { title: "", type: "council_meeting", description: "", location: "", virtualLink: "", agenda: "", startsAt: "", durationMinutes: "" };
  const [form, setForm] = useState(emptyForm);

  function field(k: keyof typeof emptyForm, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  useEffect(() => {
    fetch("/api/admin/meetings", { headers: { [APP_CONFIG.adminTokenHeader]: getAdminToken() } })
      .then((r) => r.json())
      .then((d) => setMeetings(d.meetings ?? []))
      .finally(() => setLoading(false));
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
    setShowForm(true);
  }

  function openEdit(m: Meeting) {
    setEditingId(m.id);
    setForm({
      title: m.title,
      type: m.type,
      description: m.description,
      location: m.location ?? "",
      virtualLink: m.virtualLink ?? "",
      agenda: m.agenda ?? "",
      startsAt: new Date(m.startsAt).toISOString().slice(0, 16),
      durationMinutes: m.durationMinutes?.toString() ?? "",
    });
    setFormError(null);
    setShowForm(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.startsAt) {
      setFormError("Title, description and date/time are required.");
      return;
    }
    setSubmitting(true); setFormError(null);
    const token = getAdminToken();
    const payload = {
      title: form.title.trim(),
      type: form.type,
      description: form.description.trim(),
      location: form.location.trim() || null,
      virtualLink: form.virtualLink.trim() || null,
      agenda: form.agenda.trim() || null,
      startsAt: new Date(form.startsAt).toISOString(),
      durationMinutes: form.durationMinutes ? parseInt(form.durationMinutes) : null,
    };

    const url = editingId ? `/api/admin/meetings/${editingId}` : "/api/admin/meetings";
    const method = editingId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json", [APP_CONFIG.adminTokenHeader]: token },
      body: JSON.stringify(payload),
    });
    setSubmitting(false);

    if (!res.ok) { setFormError("Failed to save meeting."); return; }
    const { meeting } = await res.json();
    if (editingId) {
      setMeetings((prev) => prev.map((m) => (m.id === editingId ? meeting : m)));
    } else {
      setMeetings((prev) => [...prev, meeting].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()));
    }
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function setStatus(id: string, status: Meeting["status"]) {
    setUpdating(id);
    const res = await fetch(`/api/admin/meetings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", [APP_CONFIG.adminTokenHeader]: getAdminToken() },
      body: JSON.stringify({ status }),
    });
    setUpdating(null);
    if (res.ok) {
      const { meeting } = await res.json();
      setMeetings((prev) => prev.map((m) => (m.id === id ? meeting : m)));
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this meeting?")) return;
    setUpdating(id);
    await fetch(`/api/admin/meetings/${id}`, {
      method: "DELETE",
      headers: { [APP_CONFIG.adminTokenHeader]: getAdminToken() },
    });
    setUpdating(null);
    setMeetings((prev) => prev.filter((m) => m.id !== id));
  }

  const upcoming  = meetings.filter((m) => m.status === "upcoming");
  const past      = meetings.filter((m) => m.status === "completed" || m.status === "cancelled");

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 md:px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Public Meetings</h1>
            <p className="text-xs text-gray-500 mt-0.5">{APP_CONFIG.municipalityName}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/meetings" target="_blank" className="text-xs text-blue-600 hover:underline font-medium">Public view ↗</Link>
            <button
              onClick={showForm ? () => { setShowForm(false); setEditingId(null); } : openCreate}
              className="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-blue-700 transition-colors"
            >
              {showForm ? "Cancel" : "+ New meeting"}
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 md:px-6 py-6 max-w-4xl space-y-6">

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-2xl border border-blue-200 p-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-4">{editingId ? "Edit meeting" : "Schedule a new meeting"}</h2>
            <form onSubmit={submit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Title *</label>
                  <input
                    type="text" maxLength={200} required
                    value={form.title} onChange={(e) => field("title", e.target.value)}
                    placeholder="e.g. Monthly Council Meeting — July 2026"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Type</label>
                  <select value={form.type} onChange={(e) => field("type", e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600">
                    {TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Date & Time *</label>
                  <input type="datetime-local" required
                    value={form.startsAt} onChange={(e) => field("startsAt", e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Duration (minutes)</label>
                  <input type="number" min={15} max={480} placeholder="e.g. 90"
                    value={form.durationMinutes} onChange={(e) => field("durationMinutes", e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Location</label>
                  <input type="text" maxLength={300} placeholder="e.g. Council Chambers, 12 Main St"
                    value={form.location} onChange={(e) => field("location", e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Virtual link (optional)</label>
                  <input type="url" placeholder="https://zoom.us/j/..."
                    value={form.virtualLink} onChange={(e) => field("virtualLink", e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Description *</label>
                  <textarea maxLength={3000} required rows={3}
                    value={form.description} onChange={(e) => field("description", e.target.value)}
                    placeholder="Brief description of the meeting's purpose and key topics…"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Agenda (optional)</label>
                  <textarea maxLength={5000} rows={4}
                    value={form.agenda} onChange={(e) => field("agenda", e.target.value)}
                    placeholder={"1. Opening & apologies\n2. Adoption of agenda\n3. …"}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none font-mono text-xs"
                  />
                </div>
              </div>

              {formError && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{formError}</p>
              )}

              <div className="flex gap-2">
                <button type="submit" disabled={submitting}
                  className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-40">
                  {submitting ? "Saving…" : editingId ? "Save changes" : "Schedule meeting"}
                </button>
                <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }}
                  className="px-4 py-2 border border-gray-300 text-sm text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Upcoming meetings */}
        <div>
          <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            Upcoming
            {upcoming.length > 0 && (
              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">{upcoming.length}</span>
            )}
          </h2>
          {loading ? (
            <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-24 bg-white rounded-2xl border border-gray-100 animate-pulse" />)}</div>
          ) : upcoming.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 px-5 py-8 text-center text-sm text-gray-400">
              No upcoming meetings scheduled. <button onClick={openCreate} className="text-blue-600 hover:underline font-medium">Schedule one</button>
            </div>
          ) : (
            <div className="space-y-3">
              {upcoming.map((m) => {
                const cfg = TYPE_CONFIG[m.type] ?? TYPE_CONFIG.other;
                const isPast = new Date(m.startsAt) < new Date();
                return (
                  <div key={m.id} className="bg-white rounded-2xl border border-gray-100 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="text-2xl shrink-0 mt-0.5">{cfg.icon}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <p className="font-semibold text-gray-900 text-sm">{m.title}</p>
                            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${cfg.color}`}>{cfg.label}</span>
                            {isPast && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700">Past start time</span>}
                          </div>
                          <p className="text-xs text-gray-500">{fmtDate(m.startsAt)}{m.durationMinutes ? ` · ${m.durationMinutes} min` : ""}</p>
                          {m.location && <p className="text-xs text-gray-500 mt-0.5">📍 {m.location}</p>}
                          {m.virtualLink && <p className="text-xs text-blue-600 mt-0.5 truncate">🔗 Virtual meeting available</p>}
                          <p className="text-xs text-gray-600 mt-1.5 line-clamp-2">{m.description}</p>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 shrink-0">
                        <button onClick={() => openEdit(m)} disabled={updating === m.id}
                          className="px-2.5 py-1 border border-gray-200 text-xs text-gray-600 font-medium rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-40">
                          Edit
                        </button>
                        <button onClick={() => setStatus(m.id, "cancelled")} disabled={updating === m.id}
                          className="px-2.5 py-1 border border-orange-200 text-xs text-orange-600 font-medium rounded-lg hover:bg-orange-50 transition-colors disabled:opacity-40">
                          Cancel
                        </button>
                        <button onClick={() => setStatus(m.id, "completed")} disabled={updating === m.id}
                          className="px-2.5 py-1 border border-green-200 text-xs text-green-600 font-medium rounded-lg hover:bg-green-50 transition-colors disabled:opacity-40">
                          Complete
                        </button>
                        <button onClick={() => remove(m.id)} disabled={updating === m.id}
                          className="px-2.5 py-1 border border-red-200 text-xs text-red-500 font-medium rounded-lg hover:bg-red-50 transition-colors disabled:opacity-40">
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Past / cancelled */}
        {past.length > 0 && (
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-gray-500 hover:text-gray-700 select-none list-none flex items-center gap-2">
              <svg className="w-3.5 h-3.5 transition-transform open:rotate-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
              Past &amp; cancelled ({past.length})
            </summary>
            <div className="space-y-3 mt-3">
              {past.map((m) => {
                const cfg = TYPE_CONFIG[m.type] ?? TYPE_CONFIG.other;
                return (
                  <div key={m.id} className={`bg-white rounded-2xl border p-4 opacity-70 ${m.status === "cancelled" ? "border-red-100" : "border-gray-100"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="text-xl shrink-0 mt-0.5 grayscale">{cfg.icon}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <p className="font-medium text-gray-700 text-sm">{m.title}</p>
                            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${m.status === "cancelled" ? "bg-red-100 text-red-600" : "bg-gray-100 text-gray-500"}`}>
                              {m.status === "cancelled" ? "Cancelled" : "Completed"}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400">{fmtDate(m.startsAt)}</p>
                        </div>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        {m.status === "cancelled" && (
                          <button onClick={() => setStatus(m.id, "upcoming")} disabled={updating === m.id}
                            className="px-2.5 py-1 border border-gray-200 text-xs text-gray-600 font-medium rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-40">
                            Restore
                          </button>
                        )}
                        <button onClick={() => remove(m.id)} disabled={updating === m.id}
                          className="px-2.5 py-1 border border-red-200 text-xs text-red-500 font-medium rounded-lg hover:bg-red-50 transition-colors disabled:opacity-40">
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </details>
        )}

      </div>
    </main>
  );
}
