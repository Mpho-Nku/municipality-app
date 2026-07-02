import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { StatusBadge, SeverityBadge } from "@/components/ui/Badge";
import type { Severity, ReportStatus } from "@/types";

export const metadata = { title: "My Reports" };

export default async function MyReportsPage() {
  const session = await auth();

  if (!session) {
    redirect("/");
  }

  const reports = await prisma.report.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      referenceNumber: true,
      category: true,
      description: true,
      severity: true,
      status: true,
      address: true,
      createdAt: true,
    },
  });

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <Link href="/resident" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-blue-600 transition-colors mb-4">
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
        Dashboard
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">My Reports</h1>
      <p className="text-sm text-gray-500 mb-6">
        Reports you submitted while signed in as <strong>{session.user.email}</strong>
      </p>

      {reports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
          <p className="text-gray-500 mb-4">You haven&apos;t submitted any reports yet.</p>
          <Link
            href="/report/new"
            className="inline-block px-6 py-2.5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors"
          >
            Report an issue
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {reports.map((r) => (
            <li key={r.id}>
              <Link
                href={`/report/${r.referenceNumber}`}
                className="block bg-white rounded-2xl border border-gray-200 p-4 hover:border-blue-300 hover:bg-blue-50 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-400 font-mono mb-0.5">{r.referenceNumber}</p>
                    <p className="text-sm font-medium text-gray-900 truncate">{r.address}</p>
                    <p className="text-sm text-gray-500 line-clamp-1 mt-0.5">{r.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <StatusBadge status={r.status as ReportStatus} />
                    <SeverityBadge severity={r.severity as Severity} />
                  </div>
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  {new Date(r.createdAt).toLocaleDateString("en-ZA", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
