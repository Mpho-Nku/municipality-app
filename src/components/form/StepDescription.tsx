"use client";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/categories";
import type { FormState } from "@/types";
import type { CategorizationResult } from "@/lib/categorize";

interface Props {
  form: FormState;
  setForm: (f: Partial<FormState>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function StepDescription({ form, setForm, onNext, onBack }: Props) {
  const [suggestion, setSuggestion] = useState<CategorizationResult | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canProceed = form.description.trim().length >= 10;

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (form.description.length < 10) { setSuggestion(null); return; }

    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/categorize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ description: form.description }),
        });
        if (res.ok) setSuggestion(await res.json());
      } catch { /* ignore network errors */ }
    }, 400);

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [form.description]);

  const suggestedCat = suggestion ? CATEGORY_MAP[suggestion.category] : null;

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Describe the issue</h2>
      <p className="text-gray-500 mb-4">
        Include as many details as possible — location clues, how long it&apos;s been there, any safety concerns.
      </p>

      <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
        Description <span className="text-red-500" aria-hidden="true">*</span>
      </label>
      <textarea
        id="description"
        value={form.description}
        onChange={(e) => setForm({ description: e.target.value })}
        rows={5}
        maxLength={2000}
        placeholder="e.g. Large pothole approximately 50cm wide and 10cm deep on the southbound lane…"
        required
        className="w-full px-3 py-2.5 border border-gray-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-600 text-base"
      />
      <p className="text-right text-xs text-gray-400 mt-1">{form.description.length}/2000</p>

      {/* Live category suggestion */}
      {suggestedCat && (
        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-xl text-sm">
          <p className="text-blue-800 font-medium">
            {suggestedCat.icon} Looks like: <strong>{suggestedCat.label}</strong>
            {" "}→ routes to <strong>{suggestedCat.department}</strong>
          </p>
          {suggestion!.category !== form.category && (
            <p className="text-blue-700 mt-1">
              You selected <strong>{CATEGORY_MAP[form.category as keyof typeof CATEGORY_MAP]?.label ?? form.category}</strong>.{" "}
              <button
                className="underline font-semibold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-600 rounded"
                onClick={() => setForm({ category: suggestion!.category })}
              >
                Switch to {suggestedCat.label}
              </button>
            </p>
          )}
        </div>
      )}

      {/* Override category */}
      <div className="mt-4">
        <label htmlFor="cat-override" className="block text-sm font-medium text-gray-700 mb-1">
          Category (optional override)
        </label>
        <select
          id="cat-override"
          value={form.category}
          onChange={(e) => setForm({ category: e.target.value })}
          className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 text-base bg-white"
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-3 mt-6">
        <button onClick={onBack} className="flex-1 py-2.5 border border-gray-300 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400">
          Back
        </button>
        <button
          onClick={onNext}
          disabled={!canProceed}
          className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          Next
        </button>
      </div>
    </div>
  );
}
