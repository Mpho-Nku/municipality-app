"use client";
import { useState } from "react";
import type { ReportStatus } from "@/types";

interface Props {
  referenceNumber: string;
  currentStatus: ReportStatus;
}

const STATUS_OPTIONS: { value: ReportStatus; label: string }[] = [
  { value: "submitted", label: "Submitted" },
  { value: "in_review", label: "In Review" },
  { value: "assigned",  label: "Assigned"  },
  { value: "resolved",  label: "Resolved"  },
  { value: "closed",    label: "Closed"    },
];

export function StaffStatusUpdateForm({ referenceNumber, currentStatus }: Props) {
  const [status, setStatus] = useState<ReportStatus>(currentStatus);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    const res = await fetch(`/api/staff/reports/${referenceNumber}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, note: note || undefined }),
    });

    setSaving(false);
    if (res.ok) {
      setSaved(true);
      setNote("");
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed to update status.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div>
        <label htmlFor="s-status" className="block text-sm font-medium text-gray-700 mb-1">New status</label>
        <select
          id="s-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as ReportStatus)}
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="s-note" className="block text-sm font-medium text-gray-700 mb-1">Note (optional)</label>
        <textarea
          id="s-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={1000}
          placeholder="Add a note for the resident…"
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {saved && <p className="text-sm text-green-600 font-medium">Status updated ✓</p>}

      <button
        type="submit"
        disabled={saving}
        className="py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        {saving ? "Saving…" : "Update status"}
      </button>
    </form>
  );
}
