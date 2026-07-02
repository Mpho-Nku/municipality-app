import Link from "next/link";
import { APP_CONFIG } from "@/lib/config";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="text-center">
        <p className="text-6xl font-black text-gray-200 mb-4">404</p>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Page not found</h1>
        <p className="text-gray-600 mb-6">
          That page doesn&apos;t exist. If you&apos;re looking for a report, check your reference number.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/" className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors">
            Go home
          </Link>
          <Link href="/report/new" className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors">
            File a report
          </Link>
        </div>
        <p className="mt-6 text-sm text-red-600">
          Emergency? Call <strong>{APP_CONFIG.emergencyNumber}</strong>
        </p>
      </div>
    </main>
  );
}
