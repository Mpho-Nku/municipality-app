"use client";
import { useState } from "react";
import { useAppDispatch } from "@/lib/store/hooks";
import { addToast } from "@/lib/store/uiSlice";
import { fetchNotifications } from "@/lib/store/notificationsSlice";

export function EscalateButton() {
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    const res = await fetch("/api/admin/escalate", { method: "POST" }).catch(() => null);
    setLoading(false);

    if (!res?.ok) {
      dispatch(addToast({ message: "Escalation failed. Try again.", variant: "error" }));
      return;
    }

    const data = await res.json().catch(() => ({}));
    dispatch(addToast({
      message: data.escalated > 0
        ? `Escalated ${data.escalated} report${data.escalated !== 1 ? "s" : ""}. Staff notified.`
        : "No overdue reports to escalate.",
      variant: data.escalated > 0 ? "warning" : "info",
    }));

    // Refresh notifications so admin sees the escalation alerts
    dispatch(fetchNotifications());
  }

  return (
    <button
      onClick={run}
      disabled={loading}
      className="shrink-0 px-4 py-2 bg-amber-600 text-white text-sm font-semibold rounded-xl hover:bg-amber-700 transition-colors disabled:opacity-50 whitespace-nowrap"
    >
      {loading ? "Escalating…" : "Escalate now"}
    </button>
  );
}
