"use client";
import { useState } from "react";

interface Props {
  onLeave: boolean;
  leaveTo: string | null; // ISO string or null
}

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });
}

export function LeaveWidget({ onLeave: initialOnLeave, leaveTo: initialLeaveTo }: Props) {
  const [onLeave, setOnLeave] = useState(initialOnLeave);
  const [leaveTo, setLeaveTo] = useState(initialLeaveTo ?? "");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // today in YYYY-MM-DD for the date input min
  const today = new Date().toISOString().split("T")[0];

  async function goOnLeave() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/staff/leave", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leaveTo: leaveTo || null }),
    });
    setLoading(false);
    if (res.ok) {
      setOnLeave(true);
      setShowForm(false);
    } else {
      setError("Failed to update leave status.");
    }
  }

  async function returnFromLeave() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/staff/leave", { method: "DELETE" });
    setLoading(false);
    if (res.ok) {
      setOnLeave(false);
      setLeaveTo("");
    } else {
      setError("Failed to update leave status.");
    }
  }

  if (onLeave) {
    return (
      <div className="bg-white rounded-2xl border border-amber-200 p-5">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center shrink-0 text-base">🏖</div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900">You are on leave</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {leaveTo
                ? `You will be automatically marked available on ${fmt(leaveTo)}.`
                : "No return date set — mark yourself available when you're back."}
            </p>
            <p className="text-xs text-amber-700 mt-1.5">You won't appear in the assignment pool while on leave.</p>
          </div>
        </div>
        <button
          onClick={returnFromLeave}
          disabled={loading}
          className="mt-4 w-full px-3 py-2 bg-gray-900 text-white rounded-xl text-sm font-semibold hover:bg-gray-700 transition-colors disabled:opacity-40"
        >
          {loading ? "Updating…" : "I'm back — mark me available"}
        </button>
        {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-semibold text-gray-900">Availability</h3>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
          Active
        </span>
      </div>
      <p className="text-xs text-gray-500 mb-4">
        Going on leave? Flag yourself so reports aren't assigned to you while you're away.
      </p>

      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          className="w-full px-3 py-2 border border-amber-300 text-amber-700 rounded-xl text-sm font-semibold hover:bg-amber-50 transition-colors"
        >
          🏖 Set leave
        </button>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Return date <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <input
              type="date"
              min={today}
              value={leaveTo}
              onChange={(e) => setLeaveTo(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <p className="text-[11px] text-gray-400 mt-1">Leave blank if you don't know yet. You can clear it manually when you're back.</p>
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              onClick={goOnLeave}
              disabled={loading}
              className="flex-1 px-3 py-2 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600 transition-colors disabled:opacity-40"
            >
              {loading ? "Saving…" : "Confirm leave"}
            </button>
            <button
              onClick={() => { setShowForm(false); setError(null); }}
              className="px-3 py-2 border border-gray-300 text-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
