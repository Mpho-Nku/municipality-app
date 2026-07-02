"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { FormState } from "@/types";

const LeafletPinMap = dynamic(() => import("@/components/map/LeafletPinMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-64 bg-gray-100 rounded-xl flex items-center justify-center text-gray-500">
      Loading map…
    </div>
  ),
});

interface Props {
  form: FormState;
  setForm: (f: Partial<FormState>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function StepLocation({ form, setForm, onNext, onBack }: Props) {
  const [mapError, setMapError] = useState(false);

  const canProceed = form.latitude !== null && form.longitude !== null && form.address.trim().length > 2;

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Where is the issue?</h2>
      <p className="text-gray-500 mb-4">
        Drop a pin on the map <strong>and</strong> enter a street address or nearest intersection.
      </p>

      {!mapError ? (
        <div className="mb-4 rounded-xl overflow-hidden border border-gray-200">
          <LeafletPinMap
            lat={form.latitude}
            lng={form.longitude}
            onPin={(lat, lng) => setForm({ latitude: lat, longitude: lng })}
            onError={() => setMapError(true)}
          />
        </div>
      ) : (
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-xl text-sm text-yellow-800">
          Map could not be loaded. Please enter the address below — that is sufficient to file your report.
        </div>
      )}

      <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
        Street address or nearest intersection <span className="text-red-500" aria-hidden="true">*</span>
      </label>
      <input
        id="address"
        type="text"
        value={form.address}
        onChange={(e) => setForm({ address: e.target.value })}
        placeholder="e.g. Corner of Bree St and Buitenkant St"
        required
        className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 text-base"
      />

      {form.latitude !== null && (
        <p className="mt-2 text-xs text-gray-500">
          Pin set at {form.latitude.toFixed(5)}, {form.longitude!.toFixed(5)}
        </p>
      )}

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
