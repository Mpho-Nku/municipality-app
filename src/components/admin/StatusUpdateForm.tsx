"use client";
import { useState } from "react";
import { APP_CONFIG } from "@/lib/config";
import type { ReportStatus } from "@/types";

interface Props {
  referenceNumber: string;
  currentStatus: ReportStatus;
  adminToken: string;
  onUpdated: (newStatus: ReportStatus, note: string) => void;
}

const STATUS_OPTIONS: { value: ReportStatus; label: string }[] = [
  { value: "submitted", label: "Submitted" },
  { value: "in_review", label: "In Review" },
  { value: "assigned",  label: "Assigned"  },
  { value: "resolved",  label: "Resolved"  },
  { value: "closed",    label: "Closed"    },
];

export function StatusUpdateForm({ referenceNumber, currentStatus, adminToken, onUpdated }: Props) {
  const [status, setStatus] = useState<ReportStatus>(currentStatus);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const res = await fetch(`/api/reports/${referenceNumber}/status`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        [APP_CONFIG.adminTokenHeader]: adminToken,
      },
      body: JSON.stringify({ status, note: note || undefined }),
    });

    setSaving(false);

    if (res.ok) {
      onUpdated(status, note);
      setNote("");
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed to update status.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div>
        <label htmlFor="new-status" className="block text-sm font-medium text-gray-700 mb-1">
          New status
        </label>
        <select
          id="new-status"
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
        <label htmlFor="update-note" className="block text-sm font-medium text-gray-700 mb-1">
          Note (optional)
        </label>
        <textarea
          id="update-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={1000}
          placeholder="Add a note for the resident…"
          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={saving}
        className="py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        {saving ? "Saving…" : "Update status"}
      </button>
    </form>
  );
}
