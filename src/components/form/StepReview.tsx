"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CATEGORY_MAP } from "@/lib/categories";
import type { FormState } from "@/types";
import type { DuplicateMatch } from "@/lib/dedup";

interface Props {
  form: FormState;
  onSubmit: () => void;
  onBack: () => void;
  onGoToStep: (step: number) => void;
  submitting: boolean;
  submitError: string | null;
}

function fmtDistance(m: number) {
  return m < 1000 ? `${m}m away` : `${(m / 1000).toFixed(1)}km away`;
}

export function StepReview({ form, onSubmit, onBack, onGoToStep, submitting, submitError }: Props) {
  const cat = CATEGORY_MAP[form.category as keyof typeof CATEGORY_MAP];

  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [dupChecked, setDupChecked] = useState(false);
  const [dupExpanded, setDupExpanded] = useState(false);

  useEffect(() => {
    if (!form.latitude || !form.longitude || !form.description) {
      setDupChecked(true);
      return;
    }
    fetch("/api/reports/check-duplicates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: form.category,
        latitude: form.latitude,
        longitude: form.longitude,
        description: form.description,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.duplicates)) setDuplicates(data.duplicates);
      })
      .catch(() => {})
      .finally(() => setDupChecked(true));
  // Run once when the review step mounts
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function row(label: string, value: React.ReactNode, step: number) {
    return (
      <div className="flex items-start justify-between py-3 border-b border-gray-100 last:border-0 gap-4">
        <dt className="text-sm text-gray-500 font-medium w-28 flex-shrink-0">{label}</dt>
        <dd className="text-sm text-gray-900 flex-1">{value}</dd>
        <button
          onClick={() => onGoToStep(step)}
          className="text-xs text-blue-600 underline flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          aria-label={`Edit ${label}`}
        >
          Edit
        </button>
      </div>
    );
  }

  const likelyDups = duplicates.filter((d) => d.confidence === "likely");
  const possibleDups = duplicates.filter((d) => d.confidence === "possible");
  const hasDups = duplicates.length > 0;

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Review your report</h2>
      <p className="text-gray-500 mb-5">Check everything looks right before submitting.</p>

      <dl className="bg-gray-50 rounded-2xl px-4 py-1 mb-5">
        {row("Category", <span>{cat?.icon} {cat?.label ?? form.category}</span>, 1)}
        {row("Location", <span>{form.address}{form.latitude !== null && <span className="text-gray-400 ml-1">({form.latitude.toFixed(4)}, {form.longitude!.toFixed(4)})</span>}</span>, 2)}
        {row("Description", <span className="whitespace-pre-wrap">{form.description}</span>, 3)}
        {row("Severity", <span className="capitalize">{form.severity}</span>, 4)}
        {row("Photo", form.photoFile ? "Photo attached" : "No photo", 5)}
        {row(
          "Contact",
          form.reporterName || form.reporterEmail || form.reporterPhone
            ? <span>{[form.reporterName, form.reporterEmail, form.reporterPhone].filter(Boolean).join(" · ")}</span>
            : "Anonymous",
          6
        )}
        {row("Updates", form.wantsUpdates ? "Yes, by email" : "No", 6)}
      </dl>

      {/* Duplicate warning */}
      {dupChecked && hasDups && (
        <div className={`mb-4 rounded-2xl border p-4 ${likelyDups.length > 0 ? "bg-amber-50 border-amber-200" : "bg-yellow-50 border-yellow-200"}`}>
          <div className="flex items-start gap-3">
            <span className="text-xl shrink-0 mt-0.5">⚠️</span>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-semibold ${likelyDups.length > 0 ? "text-amber-900" : "text-yellow-900"}`}>
                {likelyDups.length > 0
                  ? `${likelyDups.length} similar report${likelyDups.length !== 1 ? "s" : ""} already exist${likelyDups.length === 1 ? "s" : ""} nearby`
                  : `${possibleDups.length} possible similar report${possibleDups.length !== 1 ? "s" : ""} found nearby`}
              </p>
              <p className={`text-xs mt-0.5 ${likelyDups.length > 0 ? "text-amber-700" : "text-yellow-700"}`}>
                This issue may already be logged. Check before submitting to avoid duplicates.
              </p>

              <button
                onClick={() => setDupExpanded((v) => !v)}
                className="text-xs font-semibold text-blue-600 hover:underline mt-2"
              >
                {dupExpanded ? "Hide details ↑" : "Show similar reports ↓"}
              </button>

              {dupExpanded && (
                <div className="mt-3 space-y-2">
                  {duplicates.map((d) => (
                    <div key={d.referenceNumber} className="bg-white rounded-xl border border-gray-200 px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono text-xs text-gray-500">{d.referenceNumber}</span>
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${d.confidence === "likely" ? "bg-amber-100 text-amber-700" : "bg-yellow-100 text-yellow-700"}`}>
                            {d.confidence === "likely" ? "Likely duplicate" : "Possible match"}
                          </span>
                          <span className="text-[10px] text-gray-400">{fmtDistance(d.distanceMeters)}</span>
                        </div>
                      </div>
                      <p className="text-xs text-gray-600 line-clamp-2">{d.description}</p>
                      <p className="text-[10px] text-gray-400 mt-1 truncate">📍 {d.address}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <p className="text-xs text-gray-500 mt-3 pt-3 border-t border-amber-100">
            You can still submit if your report is about a different issue or location.
          </p>
        </div>
      )}

      {submitError && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 mb-4">
          {submitError}
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={onBack} disabled={submitting} className="flex-1 py-2.5 border border-gray-300 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 disabled:opacity-40">
          Back
        </button>
        <button
          onClick={onSubmit}
          disabled={submitting}
          className="flex-1 py-2.5 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600"
        >
          {submitting ? "Submitting…" : hasDups ? "Submit anyway" : "Submit report"}
        </button>
      </div>
    </div>
  );
}
