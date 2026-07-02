"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { APP_CONFIG } from "@/lib/config";

interface Props {
  requestId: string;
  adminToken: string;
}

export function RemovalRequestActions({ requestId, adminToken }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<"approve" | "deny" | null>(null);

  async function handle(action: "approve" | "deny") {
    setLoading(action);
    await fetch(`/api/admin/removal-requests/${requestId}`, {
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
        className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition-colors disabled:opacity-40 whitespace-nowrap"
      >
        {loading === "approve" ? "…" : "Approve"}
      </button>
      <button
        onClick={() => handle("deny")}
        disabled={loading !== null}
        className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs font-semibold hover:bg-gray-50 transition-colors disabled:opacity-40"
      >
        {loading === "deny" ? "…" : "Deny"}
      </button>
    </div>
  );
}
