"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

const REF_RE = /^CR-\d{4}-\d{6}$/;

function normalise(raw: string): string {
  const stripped = raw.trim().toUpperCase().replace(/\s+/g, "");
  // allow typing just the digits part: "000003" → "CR-2026-000003"
  if (/^\d{6}$/.test(stripped)) {
    return `CR-${new Date().getFullYear()}-${stripped}`;
  }
  return stripped;
}

export function TrackInput({ defaultValue }: { defaultValue?: string }) {
  const router = useRouter();
  const [ref, setRef] = useState(defaultValue ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const clean = normalise(ref);
    if (!REF_RE.test(clean)) {
      setError("Enter a valid reference number, e.g. CR-2026-000001");
      return;
    }
    setError(null);
    startTransition(() => {
      router.push(`/report/${clean}`);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 w-full">
      <div className="flex gap-2">
        <label htmlFor="track-ref" className="sr-only">Reference number</label>
        <input
          id="track-ref"
          type="text"
          value={ref}
          onChange={(e) => { setRef(e.target.value); setError(null); }}
          placeholder="CR-2026-000001"
          autoComplete="off"
          spellCheck={false}
          className={`flex-1 px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 transition-colors ${
            error ? "border-red-400 bg-red-50" : "border-gray-300"
          }`}
        />
        <button
          type="submit"
          disabled={pending}
          className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-60"
        >
          {pending ? "…" : "Track"}
        </button>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </form>
  );
}
