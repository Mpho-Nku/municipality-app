"use client";
import { useEffect, useState } from "react";

interface Announcement {
  id: string;
  title: string;
  body: string;
  type: string;
  area: string | null;
  status: "active" | "resolved";
  startsAt: string;
  endsAt: string | null;
  createdAt: string;
}

const TYPE_CONFIG: Record<string, { icon: string; label: string; color: string }> = {
  water_outage:  { icon: "💧", label: "Water outage",   color: "border-blue-200 bg-blue-50"   },
  load_shedding: { icon: "⚡", label: "Load shedding",  color: "border-yellow-200 bg-yellow-50" },
  road_closure:  { icon: "🚧", label: "Road closure",   color: "border-orange-200 bg-orange-50" },
  maintenance:   { icon: "🔧", label: "Maintenance",    color: "border-gray-200 bg-gray-50"    },
  general:       { icon: "📢", label: "General notice", color: "border-purple-200 bg-purple-50" },
};

const TYPE_OPTIONS = Object.entries(TYPE_CONFIG).map(([value, cfg]) => ({ value, label: `${cfg.icon} ${cfg.label}` }));

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState("general");
  const [area, setArea] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/announcements")
      .then(r => r.json())
      .then(setAnnouncements)
      .finally(() => setLoading(false));
  }, []);

  async function create() {
    if (!title.trim() || !body.trim()) { setFormError("Title and body are required."); return; }
    setSubmitting(true); setFormError(null);

    const res = await fetch("/api/admin/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim(), body: body.trim(), type,
        area: area.trim() || undefined,
        endsAt: endsAt ? new Date(endsAt).toISOString() : undefined,
      }),
    });

    setSubmitting(false);
    if (res.ok) {
      const item = await res.json() as Announcement;
      setAnnouncements(prev => [item, ...prev]);
      setTitle(""); setBody(""); setType("general"); setArea(""); setEndsAt("");
      setShowForm(false);
    } else {
      setFormError("Failed to post. Please try again.");
    }
  }

  async function resolve(id: string) {
    setUpdating(id + "resolve");
    const res = await fetch(`/api/admin/announcements/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "resolved" }),
    });
    setUpdating(null);
    if (res.ok) {
      const updated = await res.json() as Announcement;
      setAnnouncements(prev => prev.map(a => a.id === id ? updated : a));
    }
  }

  async function remove(id: string) {
    setUpdating(id + "delete");
    await fetch(`/api/admin/announcements/${id}`, { method: "DELETE" });
    setUpdating(null);
    setAnnouncements(prev => prev.filter(a => a.id !== id));
  }

  const active = announcements.filter(a => a.status === "active");
  const resolved = announcements.filter(a => a.status === "resolved");

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Service Announcements</h1>
            <p className="text-xs text-gray-500 mt-0.5">All residents are notified immediately when you post or resolve an announcement.</p>
          </div>
          <button
            onClick={() => setShowForm(v => !v)}
            className="shrink-0 px-3 py-1.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors"
          >
            {showForm ? "Cancel" : "+ New announcement"}
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">

        {/* Create form */}
        {showForm && (
          <div className="bg-white rounded-2xl border border-blue-200 p-5 space-y-4">
            <h2 className="font-semibold text-sm text-gray-900">New service announcement</h2>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">Type <span className="text-red-500">*</span></label>
                <select
                  value={type}
                  onChange={e => setType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">Title <span className="text-red-500">*</span></label>
                <input
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Planned water outage — Sandton CBD"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Area <span className="text-gray-400 font-normal">(optional)</span></label>
                <input
                  value={area}
                  onChange={e => setArea(e.target.value)}
                  placeholder="e.g. Zone A, Northern Suburbs"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Expected end time <span className="text-gray-400 font-normal">(optional)</span></label>
                <input
                  type="datetime-local"
                  value={endsAt}
                  onChange={e => setEndsAt(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">Details for residents <span className="text-red-500">*</span></label>
                <textarea
                  value={body}
                  onChange={e => setBody(e.target.value)}
                  rows={3}
                  placeholder="Explain what's happening, which areas are affected, and what residents should do."
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {formError && <p className="text-sm text-red-600">{formError}</p>}

            <div className="flex gap-2">
              <button
                onClick={create}
                disabled={submitting}
                className="flex-1 sm:flex-none px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-40"
              >
                {submitting ? "Posting…" : "Post & notify all residents"}
              </button>
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-300 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50">
                Cancel
              </button>
            </div>
            <p className="text-[11px] text-gray-400">All registered residents receive an in-app notification immediately.</p>
          </div>
        )}

        {/* Active */}
        <section>
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Active notices {active.length > 0 && <span className="ml-1 px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">{active.length}</span>}</h2>

          {loading && <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse"/>)}</div>}

          {!loading && active.length === 0 && (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-8 text-center">
              <p className="text-2xl mb-2">✅</p>
              <p className="text-sm text-gray-500">No active service disruptions.</p>
            </div>
          )}

          <div className="space-y-3">
            {active.map(a => {
              const cfg = TYPE_CONFIG[a.type] ?? TYPE_CONFIG.general;
              return (
                <div key={a.id} className={`rounded-2xl border p-4 ${cfg.color}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="text-2xl shrink-0 mt-0.5">{cfg.icon}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-gray-900 text-sm">{a.title}</p>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">ACTIVE</span>
                        </div>
                        {a.area && <p className="text-xs text-gray-500 mt-0.5">📍 {a.area}</p>}
                        <p className="text-sm text-gray-700 mt-1 leading-relaxed">{a.body}</p>
                        <div className="flex gap-3 mt-1.5 text-[11px] text-gray-500 flex-wrap">
                          <span>Posted {fmtDate(a.createdAt)}</span>
                          {a.endsAt && <span>· Expected end: {fmtDate(a.endsAt)}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 flex flex-col gap-1.5 items-end">
                      <button
                        onClick={() => resolve(a.id)}
                        disabled={updating !== null}
                        className="text-xs text-green-700 border border-green-200 hover:bg-green-50 px-2 py-1 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap"
                      >
                        {updating === a.id + "resolve" ? "…" : "✅ Mark resolved"}
                      </button>
                      <button
                        onClick={() => remove(a.id)}
                        disabled={updating !== null}
                        className="text-xs text-red-600 border border-red-200 hover:bg-red-50 px-2 py-1 rounded-lg transition-colors disabled:opacity-40"
                      >
                        {updating === a.id + "delete" ? "…" : "Delete"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Resolved */}
        {resolved.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-gray-500 mb-3">Resolved</h2>
            <div className="space-y-2">
              {resolved.slice(0, 10).map(a => {
                const cfg = TYPE_CONFIG[a.type] ?? TYPE_CONFIG.general;
                return (
                  <div key={a.id} className="bg-white rounded-xl border border-gray-100 px-4 py-3 flex items-center gap-3 opacity-60">
                    <span className="shrink-0">{cfg.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-700 truncate">{a.title}</p>
                      <p className="text-xs text-gray-400">{fmtDate(a.createdAt)}</p>
                    </div>
                    <button onClick={() => remove(a.id)} disabled={updating !== null} className="shrink-0 text-xs text-gray-400 hover:text-red-600 transition-colors">Delete</button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
