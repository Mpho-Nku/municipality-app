"use client";
import { APP_CONFIG } from "@/lib/config";

interface Props {
  onDismiss: () => void;
}

export function EmergencyBanner({ onDismiss }: Props) {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="emergency-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border-t-4 border-red-600">
        <div className="flex items-start gap-3 mb-4">
          <span className="text-4xl" aria-hidden="true">🚨</span>
          <div>
            <h2 id="emergency-title" className="text-xl font-bold text-red-700">
              This sounds like an emergency
            </h2>
            <p className="mt-1 text-gray-700 text-sm">
              Your description suggests there may be a danger to life or property.
              Please do not submit this as a standard report — call emergency services immediately.
            </p>
          </div>
        </div>

        <a
          href={`tel:${APP_CONFIG.emergencyNumber}`}
          className="flex items-center justify-center gap-2 w-full py-3 bg-red-600 text-white font-bold text-lg rounded-xl hover:bg-red-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 mb-3"
        >
          📞 Call {APP_CONFIG.emergencyNumber}
        </a>

        <button
          onClick={onDismiss}
          className="w-full py-2.5 text-sm text-gray-600 hover:text-gray-900 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 rounded"
        >
          This is not an emergency — continue my report
        </button>
      </div>
    </div>
  );
}
