"use client";
import { CATEGORIES } from "@/lib/categories";
import type { FormState } from "@/types";

interface Props {
  form: FormState;
  setForm: (f: Partial<FormState>) => void;
  onNext: () => void;
}

export function StepCategory({ form, setForm, onNext }: Props) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">What type of issue is this?</h2>
      <p className="text-gray-500 mb-6">Choose the category that best describes the problem.</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" role="list">
        {CATEGORIES.map((cat) => {
          const selected = form.category === cat.id;
          return (
            <button
              key={cat.id}
              role="listitem"
              onClick={() => {
                setForm({ category: cat.id, subType: "" });
                onNext();
              }}
              aria-pressed={selected}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 text-left
                ${selected
                  ? "border-blue-600 bg-blue-50 shadow-sm"
                  : "border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50"
                }`}
            >
              <span className="text-3xl" aria-hidden="true">{cat.icon}</span>
              <span className="text-sm font-semibold text-gray-800 text-center leading-tight">
                {cat.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
