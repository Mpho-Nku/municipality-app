"use client";
import { useSession, signIn } from "next-auth/react";
import Image from "next/image";
import type { FormState } from "@/types";

interface Props {
  form: FormState;
  setForm: (f: Partial<FormState>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function StepContact({ form, setForm, onNext, onBack }: Props) {
  const { data: session } = useSession();

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Your contact details (optional)</h2>

      {session ? (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-800 mb-5 flex items-center gap-2">
          {session.user.image && (
            <Image src={session.user.image} alt="" width={24} height={24} className="rounded-full shrink-0" />
          )}
          <span>
            Signed in as <strong>{session.user.name}</strong> — your name and email are pre-filled.
          </span>
        </div>
      ) : (
        <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-600 mb-5 flex items-center justify-between gap-3">
          <span>All fields below are optional — you can submit this report anonymously.</span>
          <button
            type="button"
            onClick={() => signIn("google", { redirectTo: "/report/new" })}
            className="shrink-0 text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap"
          >
            Sign in instead
          </button>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div>
          <label htmlFor="r-name" className="block text-sm font-medium text-gray-700 mb-1">Full name</label>
          <input
            id="r-name"
            type="text"
            value={form.reporterName}
            onChange={(e) => setForm({ reporterName: e.target.value })}
            placeholder="Your name"
            autoComplete="name"
            className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 text-base"
          />
        </div>

        <div>
          <label htmlFor="r-email" className="block text-sm font-medium text-gray-700 mb-1">Email address</label>
          <input
            id="r-email"
            type="email"
            value={form.reporterEmail}
            onChange={(e) => setForm({ reporterEmail: e.target.value })}
            placeholder="you@example.com"
            autoComplete="email"
            className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 text-base"
          />
        </div>

        <div>
          <label htmlFor="r-phone" className="block text-sm font-medium text-gray-700 mb-1">Phone number</label>
          <input
            id="r-phone"
            type="tel"
            value={form.reporterPhone}
            onChange={(e) => setForm({ reporterPhone: e.target.value })}
            placeholder="+27 82 000 0000"
            autoComplete="tel"
            className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 text-base"
          />
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={form.wantsUpdates}
            onChange={(e) => setForm({ wantsUpdates: e.target.checked })}
            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-600"
          />
          <span className="text-sm text-gray-700">Notify me by email when the status changes</span>
        </label>
      </div>

      <div className="flex gap-3 mt-6">
        <button onClick={onBack} className="flex-1 py-2.5 border border-gray-300 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400">
          Back
        </button>
        <button
          onClick={onNext}
          className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          Review report
        </button>
      </div>
    </div>
  );
}
