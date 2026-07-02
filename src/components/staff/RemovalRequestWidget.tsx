"use client";
import { useState } from "react";

interface Props {
  department: string;
  hasExisting: boolean;
}

export function RemovalRequestWidget({ department, hasExisting }: Props) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(hasExisting);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/staff/request-removal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    setSubmitting(false);
    if (res.ok) {
      setSubmitted(true);
      setOpen(false);
    } else {
      const d = await res.json().catch(() => ({})) as { error?: string };
      setError(d.error ?? "Failed to submit request.");
    }
  }

  async function cancel() {
    setCancelling(true);
    await fetch("/api/staff/request-removal", { method: "DELETE" });
    setCancelling(false);
    setSubmitted(false);
    setReason("");
  }

  if (submitted) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-5">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-900">Removal request pending</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Your request to leave <strong>{department}</strong> is awaiting admin review.
            </p>
            <button
              onClick={cancel}
              disabled={cancelling}
              className="mt-3 text-xs text-red-600 hover:underline disabled:opacity-50"
            >
              {cancelling ? "Withdrawing…" : "Withdraw request"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-semibold text-gray-900">Department membership</h3>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs font-medium">
          {department}
        </span>
      </div>
      <p className="text-xs text-gray-500 mb-4">
        You are currently assigned to <strong>{department}</strong>. If you wish to leave, you can request removal — an admin must approve it.
      </p>

      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="w-full px-3 py-2 border border-red-200 text-red-600 rounded-xl text-sm font-semibold hover:bg-red-50 transition-colors"
        >
          Request removal from department
        </button>
      ) : (
        <div className="space-y-3">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Optional: explain why you are requesting removal…"
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-red-400"
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              onClick={submit}
              disabled={submitting}
              className="flex-1 px-3 py-2 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-40"
            >
              {submitting ? "Submitting…" : "Submit request"}
            </button>
            <button
              onClick={() => { setOpen(false); setError(null); }}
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
