"use client";
import { useState } from "react";
import { useAppDispatch } from "@/lib/store/hooks";
import { addToast } from "@/lib/store/uiSlice";

const DEPARTMENTS = [
  "Public Works", "Traffic & Utilities", "Sanitation", "Water Utility",
  "Parks & Recreation", "Code Enforcement", "Animal Services",
  "Facilities Management", "General Intake",
];

interface Invite {
  id: string;
  email: string;
  role: string;
  department: string | null;
  usedAt: string | null;
  createdAt: string;
}

interface Props {
  existingInvites: Invite[];
}

export function InviteForm({ existingInvites }: Props) {
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"staff" | "admin">("staff");
  const [department, setDepartment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [invites, setInvites] = useState<Invite[]>(existingInvites);
  const [deleting, setDeleting] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setSubmitting(true);

    const res = await fetch("/api/admin/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role, department: role === "staff" ? department : undefined }),
    });

    const data = await res.json().catch(() => ({}));
    setSubmitting(false);

    if (res.ok) {
      const msg = data.status === "activated"
        ? `${email} already signed in — promoted to ${role} instantly.`
        : `Invite created. ${email} will be set as ${role} on next sign-in.`;
      dispatch(addToast({ message: msg, variant: "success" }));
      setEmail("");
      setDepartment("");
      // Refresh list
      const listRes = await fetch("/api/admin/invite");
      if (listRes.ok) setInvites(await listRes.json());
    } else {
      dispatch(addToast({ message: data.error ?? "Failed to create invite.", variant: "error" }));
    }
  }

  async function handleDelete(id: string) {
    setDeleting(id);
    const res = await fetch("/api/admin/invite", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setDeleting(null);
    if (res.ok) {
      setInvites((prev) => prev.filter((i) => i.id !== id));
      dispatch(addToast({ message: "Invite removed.", variant: "info" }));
    }
  }

  const pending = invites.filter((i) => !i.usedAt);
  const used = invites.filter((i) => i.usedAt);

  return (
    <div className="space-y-5">
      {/* Invite form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
        <h3 className="font-semibold text-gray-900 text-sm">Add by email</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="name@example.gov"
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as "staff" | "admin")}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="staff">Staff</option>
            <option value="admin">Admin</option>
          </select>
          {role === "staff" ? (
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              required
              className="px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">Select department…</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          ) : (
            <div className="flex items-center px-3 text-sm text-gray-400 italic">Full access — no dept needed</div>
          )}
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || !email || (role === "staff" && !department)}
            className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-40"
          >
            {submitting ? "Adding…" : "Add member"}
          </button>
        </div>
        <p className="text-xs text-gray-400">
          If this person has already signed in, they&apos;re promoted immediately. Otherwise they&apos;ll get the right role when they first sign in with Google.
        </p>
      </form>

      {/* Pending invites */}
      {pending.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
            Awaiting sign-in
            <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">{pending.length}</span>
          </h3>
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-gray-100">
                {pending.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{inv.email}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${inv.role === "admin" ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"}`}>
                        {inv.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{inv.department ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-gray-400">
                      Invited {new Date(inv.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDelete(inv.id)}
                        disabled={deleting === inv.id}
                        className="text-xs text-red-500 hover:text-red-700 disabled:opacity-40"
                      >
                        {deleting === inv.id ? "…" : "Remove"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Used invites (collapsed) */}
      {used.length > 0 && (
        <details className="text-xs text-gray-400">
          <summary className="cursor-pointer select-none">{used.length} invite{used.length !== 1 ? "s" : ""} already used</summary>
          <div className="mt-2 space-y-1">
            {used.map((inv) => (
              <p key={inv.id}>{inv.email} ({inv.role}{inv.department ? ` · ${inv.department}` : ""}) — used {new Date(inv.usedAt!).toLocaleDateString()}</p>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
