import Link from "next/link";
import { prisma } from "@/lib/db";
import { auth } from "@/auth";
import { CATEGORY_MAP } from "@/lib/categories";
import { StatusBadge, SeverityBadge } from "@/components/ui/Badge";
import { StatusTimeline } from "@/components/StatusTimeline";
import { TrackInput } from "@/components/TrackInput";
import { RatingWidget } from "@/components/RatingWidget";
import { CommentSection } from "@/components/CommentSection";
import { APP_CONFIG } from "@/lib/config";
import type { ReportStatus, Severity } from "@/types";

interface Props {
  params: Promise<{ reference: string }>;
}

export const dynamic = "force-dynamic";

export default async function ReportStatusPage({ params }: Props) {
  const { reference } = await params;
  const session = await auth();

  const report = await prisma.report
    .findUnique({
      where: { referenceNumber: reference },
      include: { statusUpdates: { orderBy: { createdAt: "asc" } } },
    })
    .catch(() => null);

  // Report doesn't exist — generic not-found so we don't leak existence
  if (!report) {
    return (
      <main className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-lg mx-auto">
          <Link href="/" className="text-sm text-blue-600 hover:underline">← {APP_CONFIG.appName}</Link>
          <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
            <p className="text-3xl mb-3">🔍</p>
            <h1 className="text-lg font-bold text-gray-800 mb-1">Reference not found</h1>
            <p className="text-sm text-gray-500 mb-6">No report matches <span className="font-mono">{reference}</span>. Double-check the reference number on your confirmation.</p>
            <TrackInput />
          </div>
        </div>
      </main>
    );
  }

  // Access control:
  // - Anonymous report (userId null): anyone with the reference can view — it's their only proof of ownership
  // - Linked report (userId set): only the submitter may view
  const isOwner = report.userId === null || session?.user.id === report.userId;

  if (!isOwner) {
    // Don't reveal the report exists to a different logged-in user
    const isSignedIn = !!session?.user;
    return (
      <main className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-lg mx-auto">
          <Link href="/" className="text-sm text-blue-600 hover:underline">← {APP_CONFIG.appName}</Link>
          <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
            <p className="text-3xl mb-3">🔒</p>
            <h1 className="text-lg font-bold text-gray-800 mb-1">Access restricted</h1>
            <p className="text-sm text-gray-500 mb-6">
              {isSignedIn
                ? "This report belongs to a different account. Only the person who submitted it can view it."
                : "You need to sign in with the account you used to submit this report."}
            </p>
            {!isSignedIn && (
              <Link
                href={`/signin?callbackUrl=/report/${reference}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors"
              >
                Sign in to view your report
              </Link>
            )}
            <div className="mt-6 pt-6 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-3">Tracking a different report?</p>
              <TrackInput />
            </div>
          </div>
        </div>
      </main>
    );
  }

  const cat = CATEGORY_MAP[report.category as keyof typeof CATEGORY_MAP];
  type RawUpdate = { id: string; status: string; note: string | null; createdAt: Date };
  const updates = (report.statusUpdates as RawUpdate[]).map((u) => ({
    id: u.id,
    status: u.status as ReportStatus,
    note: u.note,
    createdAt: u.createdAt.toISOString(),
  }));

  const isResolved = report.status === "resolved" || report.status === "closed";

  // Can rate: the logged-in submitter, OR anonymous submissions (no userId)
  const canRate =
    isResolved &&
    !report.ratedAt &&
    (report.userId === null || session?.user.id === report.userId);

  // Already rated — show what they submitted (only to the rater)
  const showExistingRating =
    isResolved &&
    report.ratedAt &&
    (report.userId === null || session?.user.id === report.userId);

  return (
    <main className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-lg mx-auto">
        <Link href="/" className="text-sm text-blue-600 hover:underline">
          ← {APP_CONFIG.appName}
        </Link>

        <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-gray-900">Report status</h1>
            <span className="font-mono text-sm text-gray-500">{report.referenceNumber}</span>
          </div>

          <div className="flex flex-wrap gap-2 mb-5">
            <StatusBadge status={report.status as ReportStatus} />
            <SeverityBadge severity={report.severity as Severity} />
          </div>

          <dl className="grid gap-3 text-sm mb-6">
            <div className="flex gap-2">
              <dt className="text-gray-500 w-28 flex-shrink-0">Category</dt>
              <dd className="font-medium">{cat?.icon} {cat?.label ?? report.category}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-gray-500 w-28 flex-shrink-0">Address</dt>
              <dd>{report.address}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-gray-500 w-28 flex-shrink-0">Description</dt>
              <dd className="whitespace-pre-wrap">{report.description}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-gray-500 w-28 flex-shrink-0">Submitted</dt>
              <dd>{new Date(report.createdAt).toLocaleDateString()}</dd>
            </div>
          </dl>

          {report.photoUrl && (
            <div className="mb-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={report.photoUrl}
                alt="Photo of the reported issue"
                className="w-full max-h-64 object-cover rounded-xl border border-gray-200"
              />
            </div>
          )}

          <h2 className="font-semibold text-gray-800 mb-3">Timeline</h2>
          <StatusTimeline updates={updates} />
        </div>

        {/* Rating section — only when resolved/closed */}
        {isResolved && (
          <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            {canRate ? (
              <>
                <h2 className="font-semibold text-gray-900 mb-1">How was our service?</h2>
                <p className="text-sm text-gray-500 mb-4">
                  Your report was resolved. We&apos;d love to know how we did.
                </p>
                <RatingWidget
                  referenceNumber={report.referenceNumber}
                  existingRating={null}
                  existingComment={null}
                  existingRatedAt={null}
                />
              </>
            ) : showExistingRating ? (
              <>
                <h2 className="font-semibold text-gray-900 mb-3">Your rating</h2>
                <RatingWidget
                  referenceNumber={report.referenceNumber}
                  existingRating={report.rating}
                  existingComment={report.ratingComment}
                  existingRatedAt={report.ratedAt?.toISOString() ?? null}
                />
              </>
            ) : !report.ratedAt ? (
              <p className="text-sm text-gray-500 text-center py-2">
                This report has been resolved.{" "}
                {!session ? (
                  <Link href={`/signin?callbackUrl=/report/${reference}`} className="text-blue-600 hover:underline">
                    Sign in
                  </Link>
                ) : null}{" "}
                {!session ? "to leave a rating." : ""}
              </p>
            ) : null}
          </div>
        )}

        {/* Resident can add updates — hidden once the report is closed */}
        {session?.user && report.userId === session.user.id && report.status !== "closed" && (
          <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-800 mb-1">
              {report.status === "resolved" ? "Comments" : "Add an update"}
            </h2>
            <p className="text-xs text-gray-500 mb-4">
              {report.status === "resolved"
                ? "This report has been resolved. You can leave a comment if the issue persists or was not fully addressed."
                : "Has the situation changed? Add a note — staff and admins will be notified."}
            </p>
            <CommentSection
              referenceNumber={report.referenceNumber}
              currentUserId={session.user.id}
              currentUserRole={session.user.role}
            />
          </div>
        )}

        <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-800 mb-3">Track a different report</h2>
          <TrackInput />
        </div>
      </div>
    </main>
  );
}
