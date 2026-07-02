"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

interface Collection {
  id: string;
  area: string;
  scheduledDate: string;
  status: "scheduled" | "cancelled" | "completed";
  note: string | null;
  truckId: string | null;
}

const STATUS_STYLE: Record<string, { label: string; dot: string; badge: string }> = {
  scheduled: { label: "Scheduled", dot: "bg-green-500",  badge: "bg-green-100 text-green-700 border-green-200" },
  cancelled:  { label: "Cancelled", dot: "bg-red-500",   badge: "bg-red-100 text-red-700 border-red-200" },
  completed:  { label: "Completed", dot: "bg-gray-400",  badge: "bg-gray-100 text-gray-600 border-gray-200" },
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-ZA", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  });
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" });
}

function isToday(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

function isPast(iso: string) {
  return new Date(iso) < new Date();
}

export default function AdminCollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [area, setArea] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("07:00");
  const [note, setNote] = useState("");
  const [truckId, setTruckId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/collections")
      .then((r) => r.json())
      .then(setCollections)
      .finally(() => setLoading(false));
  }, []);

  async function create() {
    if (!area.trim() || !date) { setFormError("Area and date are required."); return; }
    setSubmitting(true);
    setFormError(null);

    const scheduledDate = new Date(`${date}T${time}:00`).toISOString();
    const res = await fetch("/api/admin/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ area: area.trim(), scheduledDate, note: note.trim() || undefined, truckId: truckId.trim() || undefined }),
    });

    setSubmitting(false);
    if (res.ok) {
      const newItem = await res.json() as Collection;
      setCollections((prev) => [...prev, newItem].sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime()));
      setArea(""); setDate(""); setTime("07:00"); setNote(""); setTruckId("");
      setShowForm(false);
    } else {
      setFormError("Failed to create. Please try again.");
    }
  }

  async function updateStatus(id: string, status: "scheduled" | "cancelled" | "completed") {
    setUpdating(id + status);
    const res = await fetch(`/api/admin/collections/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setUpdating(null);
    if (res.ok) {
      const updated = await res.json() as Collection;
      setCollections((prev) => prev.map((c) => c.id === id ? updated : c));
    }
  }

  const upcoming = collections.filter((c) => !isPast(c.scheduledDate) || isToday(c.scheduledDate));
  const past = collections.filter((c) => isPast(c.scheduledDate) && !isToday(c.scheduledDate));

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Garbage Collection Schedule</h1>
            <p className="text-xs text-gray-500 mt-0.5">Residents are notified automatically when you schedule or cancel a collection.</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link href="/collections" target="_blank" className="text-xs text-blue-600 hover:underline hidden sm:inline">
              Public view ↗
            </Link>
            <button
              onClick={() => setShowForm((v) => !v)}
              className="px-3 py-1.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors"
            >
              {showForm ? "Cancel" : "+ Schedule collection"}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">

        {/* Create form */}
        {showForm && (
          <div className="bg-white rounded-2xl border border-blue-200 p-5 space-y-4">
            <h2 className="font-semibold text-gray-900 text-sm">New collection event</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Area / Zone <span className="text-red-500">*</span></label>
                <input
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Zone A — Northern Suburbs"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Truck / Vehicle ID <span className="text-gray-400 font-normal">(optional)</span></label>
                <input
                  value={truckId}
                  onChange={(e) => setTruckId(e.target.value)}
                  placeholder="e.g. T-04"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Date <span className="text-red-500">*</span></label>
                <input
                  type="date"
                  value={date}
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Start time</label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Note for residents <span className="text-gray-400 font-normal">(optional)</span></label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="e.g. Please have bins at the kerb by 06:30. Recyclables collected this week."
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {formError && <p className="text-sm text-red-600">{formError}</p>}

            <div className="flex gap-2">
              <button
                onClick={create}
                disabled={submitting}
                className="flex-1 sm:flex-none px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-40"
              >
                {submitting ? "Scheduling…" : "Schedule & notify residents"}
              </button>
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-300 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors">
                Cancel
              </button>
            </div>
            <p className="text-[11px] text-gray-400">All registered residents will receive an in-app notification immediately.</p>
          </div>
        )}

        {/* Upcoming */}
        <section>
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Upcoming &amp; today</h2>

          {loading && (
            <div className="space-y-3">
              {[1, 2].map((i) => <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />)}
            </div>
          )}

          {!loading && upcoming.length === 0 && (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-8 text-center">
              <p className="text-2xl mb-2">🗑</p>
              <p className="text-sm text-gray-500">No upcoming collections scheduled.</p>
              <button onClick={() => setShowForm(true)} className="mt-3 text-sm text-blue-600 hover:underline font-medium">Schedule one →</button>
            </div>
          )}

          <div className="space-y-3">
            {upcoming.map((c) => {
              const st = STATUS_STYLE[c.status] ?? STATUS_STYLE.scheduled;
              const today = isToday(c.scheduledDate);
              return (
                <div key={c.id} className={`bg-white rounded-2xl border p-4 ${today ? "border-blue-200 bg-blue-50/30" : "border-gray-100"} ${c.status === "cancelled" ? "opacity-60" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-xl shrink-0">🗑</div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-gray-900 text-sm">{c.area}</p>
                          {today && <span className="px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold">TODAY</span>}
                          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] font-semibold ${st.badge}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                            {st.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">{fmtDate(c.scheduledDate)} · {fmtTime(c.scheduledDate)}{c.truckId ? ` · Truck ${c.truckId}` : ""}</p>
                        {c.note && <p className="text-xs text-gray-400 mt-1 italic">{c.note}</p>}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="shrink-0 flex flex-col gap-1.5 items-end">
                      {c.status === "scheduled" && (
                        <>
                          <button
                            onClick={() => updateStatus(c.id, "cancelled")}
                            disabled={updating !== null}
                            className="text-xs text-red-600 hover:text-red-800 border border-red-200 hover:bg-red-50 px-2 py-1 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap"
                          >
                            {updating === c.id + "cancelled" ? "…" : "Cancel collection"}
                          </button>
                          <button
                            onClick={() => updateStatus(c.id, "completed")}
                            disabled={updating !== null}
                            className="text-xs text-gray-500 hover:text-gray-800 border border-gray-200 hover:bg-gray-50 px-2 py-1 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap"
                          >
                            {updating === c.id + "completed" ? "…" : "Mark done"}
                          </button>
                        </>
                      )}
                      {c.status === "cancelled" && (
                        <button
                          onClick={() => updateStatus(c.id, "scheduled")}
                          disabled={updating !== null}
                          className="text-xs text-green-700 hover:text-green-900 border border-green-200 hover:bg-green-50 px-2 py-1 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap"
                        >
                          {updating === c.id + "scheduled" ? "…" : "Reinstate"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Past collections */}
        {past.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-gray-500 mb-3">Past</h2>
            <div className="space-y-2">
              {past.slice(-10).reverse().map((c) => {
                const st = STATUS_STYLE[c.status] ?? STATUS_STYLE.completed;
                return (
                  <div key={c.id} className="bg-white rounded-xl border border-gray-100 px-4 py-3 flex items-center gap-3 opacity-70">
                    <span className="text-base shrink-0">🗑</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-700 truncate">{c.area}</p>
                      <p className="text-xs text-gray-400">{fmtDate(c.scheduledDate)}</p>
                    </div>
                    <span className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] font-semibold ${st.badge}`}>
                      {st.label}
                    </span>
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
