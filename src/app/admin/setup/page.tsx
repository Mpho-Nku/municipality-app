"use client";
import { useSession, signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { APP_CONFIG } from "@/lib/config";
import Image from "next/image";

export default function AdminSetupPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === "loading") return null;

  if (!session) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-sm text-center">
          <p className="text-4xl mb-3">🔑</p>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Admin Setup</h1>
          <p className="text-sm text-gray-500 mb-6">
            Sign in with your Google account first, then enter the admin token to claim admin rights.
          </p>
          <button
            onClick={() => signIn("google", { callbackUrl: "/admin/setup" })}
            className="w-full py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors"
          >
            Sign in with Google
          </button>
        </div>
      </main>
    );
  }

  // Already an admin
  if (session.user.role === "admin") {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-sm text-center">
          <p className="text-4xl mb-3">✅</p>
          <h1 className="text-xl font-bold text-gray-900 mb-2">You&apos;re already an admin</h1>
          <p className="text-sm text-gray-500 mb-6">Your Google account has admin access.</p>
          <button
            onClick={() => router.push("/admin")}
            className="w-full py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors"
          >
            Go to Admin Dashboard
          </button>
        </div>
      </main>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/admin/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });

    setLoading(false);

    if (res.ok) {
      // Force session refresh so role updates
      window.location.href = "/admin";
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Invalid token");
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-sm">
        <h1 className="text-xl font-bold text-gray-900 mb-1">{APP_CONFIG.appName}</h1>
        <p className="text-sm text-gray-500 mb-6">Admin setup</p>

        {/* Signed-in user */}
        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl mb-5">
          {session.user.image && (
            <Image src={session.user.image} alt="" width={36} height={36} className="rounded-full" />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{session.user.name}</p>
            <p className="text-xs text-gray-500 truncate">{session.user.email}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="admin-token" className="block text-sm font-medium text-gray-700 mb-1">
              Admin token
            </label>
            <input
              id="admin-token"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              required
              autoFocus
              placeholder="Paste the ADMIN_TOKEN from .env"
              className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm"
            />
          </div>

          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading || !token}
            className="py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            {loading ? "Claiming…" : "Claim admin access"}
          </button>
        </form>

        <p className="mt-4 text-xs text-gray-400 text-center">
          This links your Google account to admin rights permanently.
        </p>
      </div>
    </main>
  );
}
