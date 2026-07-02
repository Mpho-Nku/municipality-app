"use client";
import type { Severity, FormState } from "@/types";

interface Props {
  form: FormState;
  setForm: (f: Partial<FormState>) => void;
  onNext: () => void;
  onBack: () => void;
}

const OPTIONS: { value: Severity; label: string; emoji: string; examples: string }[] = [
  {
    value: "low",
    label: "Low",
    emoji: "🟢",
    examples: "Cosmetic issue, no safety risk. Can wait a few weeks.",
  },
  {
    value: "medium",
    label: "Medium",
    emoji: "🟡",
    examples: "Inconvenient and getting worse, or a minor hazard. Should be fixed within days.",
  },
  {
    value: "high",
    label: "High",
    emoji: "🔴",
    examples: "Immediate safety risk, risk of injury or major property damage. Needs urgent attention.",
  },
];

export function StepSeverity({ form, setForm, onNext, onBack }: Props) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">How urgent is this?</h2>
      <p className="text-gray-500 mb-6">
        This helps us prioritise. If there is danger to life, call{" "}
        <strong>emergency services</strong> instead of filing a report.
      </p>

      <div className="flex flex-col gap-3" role="radiogroup" aria-label="Issue severity">
        {OPTIONS.map((opt) => {
          const selected = form.severity === opt.value;
          return (
            <button
              key={opt.value}
              role="radio"
              aria-checked={selected}
              onClick={() => setForm({ severity: opt.value })}
              className={`flex items-start gap-4 p-4 rounded-2xl border-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2
                ${selected ? "border-blue-600 bg-blue-50" : "border-gray-200 bg-white hover:border-blue-300"}`}
            >
              <span className="text-2xl mt-0.5" aria-hidden="true">{opt.emoji}</span>
              <div>
                <p className="font-bold text-gray-900">{opt.label}</p>
                <p className="text-sm text-gray-600 mt-0.5">{opt.examples}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex gap-3 mt-6">
        <button onClick={onBack} className="flex-1 py-2.5 border border-gray-300 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400">
          Back
        </button>
        <button
          onClick={onNext}
          className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          Next
        </button>
      </div>
    </div>
  );
}
