"use client";
import Link from "next/link";
import { APP_CONFIG } from "@/lib/config";

interface Props {
  referenceNumber: string;
  routedTo: string;
}

export function StepConfirmation({ referenceNumber, routedTo }: Props) {
  return (
    <div className="text-center">
      <div className="text-6xl mb-4" aria-hidden="true">✅</div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Report submitted!</h2>
      <p className="text-gray-600 mb-6">
        Thank you for helping keep {APP_CONFIG.municipalityName} clean and safe.
      </p>

      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 mb-6">
        <p className="text-sm text-blue-700 font-medium mb-1">Your reference number</p>
        <p className="text-2xl font-mono font-bold text-blue-900">{referenceNumber}</p>
        <p className="text-xs text-blue-600 mt-1">Save this — you can use it to check the status of your report.</p>
      </div>

      <div className="bg-gray-50 rounded-2xl p-4 mb-6 text-left">
        <h3 className="font-semibold text-gray-800 mb-2">What happens next?</h3>
        <ol className="text-sm text-gray-600 list-decimal list-inside space-y-1">
          <li>Your report has been sent to <strong>{routedTo}</strong>.</li>
          <li>A staff member will review it within 2 business days.</li>
          <li>The status will update as the team works on the issue.</li>
          <li>You can track progress at any time using your reference number.</li>
        </ol>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Link
          href={`/report/${referenceNumber}`}
          className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl font-semibold text-center hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          Track my report
        </Link>
        <Link
          href="/report/new"
          className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-xl font-semibold text-center hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
        >
          Report another issue
        </Link>
      </div>
    </div>
  );
}
