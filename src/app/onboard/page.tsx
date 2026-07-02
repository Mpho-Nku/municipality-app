"use client";
import { useSession, signIn } from "next-auth/react";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

const DEPARTMENTS = [
  "Public Works",
  "Traffic & Utilities",
  "Sanitation",
  "Water Utility",
  "Parks & Recreation",
  "Code Enforcement",
  "Animal Services",
  "Facilities Management",
  "General Intake",
];

export default function OnboardPage() {
  const { data: session, status } = useSession();
  const [department, setDepartment] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === "loading") return null;

  if (!session) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-sm text-center">
          <p className="text-4xl mb-3">👋</p>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Staff Onboarding</h1>
          <p className="text-sm text-gray-500 mb-6">
            Sign in with your municipal Google account to request staff access.
          </p>
          <button
            onClick={() => signIn("google", { callbackUrl: "/onboard" })}
            className="w-full flex items-center justify-center gap-2 py-2.5 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Sign in with Google
          </button>
        </div>
      </main>
    );
  }

  if (session.user.role === "admin") {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-sm text-center">
          <p className="text-4xl mb-3">✅</p>
          <h1 className="text-xl font-bold text-gray-900 mb-2">You&apos;re an admin</h1>
          <Link href="/admin" className="text-blue-600 hover:underline text-sm">Go to Admin Dashboard →</Link>
        </div>
      </main>
    );
  }

  if (session.user.role === "staff") {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-sm text-center">
          <p className="text-4xl mb-3">✅</p>
          <h1 className="text-xl font-bold text-gray-900 mb-2">You&apos;re already set up</h1>
          <p className="text-sm text-gray-500 mb-4">Department: <strong>{session.user.department}</strong></p>
          <Link href="/staff" className="text-blue-600 hover:underline text-sm">Go to Staff Portal →</Link>
        </div>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-sm text-center">
          <p className="text-4xl mb-3">📬</p>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Request submitted!</h1>
          <p className="text-sm text-gray-500 mb-1">
            Your request to join <strong>{department}</strong> has been sent to the administrator.
          </p>
          <p className="text-sm text-gray-400 mt-3">
            You&apos;ll be able to access the staff portal once your request is approved.
          </p>
          <Link href="/" className="mt-6 inline-block text-sm text-blue-600 hover:underline">← Back to home</Link>
        </div>
      </main>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!department) return;
    setSubmitting(true);
    setError(null);

    const res = await fetch("/api/onboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ department, message: message || undefined }),
    });

    setSubmitting(false);
    if (res.ok) {
      setSubmitted(true);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed to submit request.");
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-sm">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Staff Onboarding</h1>
        <p className="text-sm text-gray-500 mb-6">Request access to the staff portal for your department.</p>

        {/* Signed-in user */}
        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl mb-5">
          {session.user.image && (
            <Image src={session.user.image} alt="" width={36} height={36} className="rounded-full shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{session.user.name}</p>
            <p className="text-xs text-gray-500 truncate">{session.user.email}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="department" className="block text-sm font-medium text-gray-700 mb-1">
              Your department <span className="text-red-500">*</span>
            </label>
            <select
              id="department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              required
              className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">Select your department…</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
              Message to admin <span className="text-gray-400">(optional)</span>
            </label>
            <textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="e.g. I'm a new field technician joining the team…"
              className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting || !department}
            className="py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            {submitting ? "Submitting…" : "Request staff access"}
          </button>
        </form>
      </div>
    </main>
  );
}
