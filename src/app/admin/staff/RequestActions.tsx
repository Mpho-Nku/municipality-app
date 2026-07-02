"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { APP_CONFIG } from "@/lib/config";

interface Props {
  requestId: string;
  adminToken: string;
}

export function RequestActions({ requestId, adminToken }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<"approve" | "deny" | null>(null);

  async function handle(action: "approve" | "deny") {
    setLoading(action);
    await fetch(`/api/admin/staff-requests/${requestId}`, {
      method: action === "approve" ? "POST" : "DELETE",
      headers: { [APP_CONFIG.adminTokenHeader]: adminToken },
    });
    setLoading(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col sm:flex-row gap-1.5">
      <button
        onClick={() => handle("approve")}
        disabled={loading !== null}
        className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-700 transition-colors disabled:opacity-40"
      >
        {loading === "approve" ? "…" : "Approve"}
      </button>
      <button
        onClick={() => handle("deny")}
        disabled={loading !== null}
        className="px-3 py-1.5 border border-red-300 text-red-600 rounded-lg text-xs font-semibold hover:bg-red-50 transition-colors disabled:opacity-40"
      >
        {loading === "deny" ? "…" : "Deny"}
      </button>
    </div>
  );
}
