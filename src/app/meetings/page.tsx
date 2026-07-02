import Link from "next/link";
import { prisma } from "@/lib/db";
import { APP_CONFIG } from "@/lib/config";
import { MeetingsCalendar } from "@/components/MeetingsCalendar";

export const dynamic = "force-dynamic";
export const metadata = {
  title: `Public Meetings — ${APP_CONFIG?.appName ?? "City Report"}`,
};

export default async function PublicMeetingsPage() {
  const meetings = await prisma.publicMeeting.findMany({
    orderBy: { startsAt: "asc" },
  });

  const upcoming = meetings.filter((m) => m.status === "upcoming");
  const nextMeeting = upcoming[0] ?? null;

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Link href="/" className="text-xs text-gray-400 hover:text-gray-600 transition-colors">← Back to home</Link>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mt-2">Public Meetings</h1>
              <p className="text-gray-500 text-sm mt-1">{APP_CONFIG.municipalityName} — Open to all residents</p>
            </div>
            {nextMeeting && (
              <div className="shrink-0 hidden sm:block bg-blue-50 border border-blue-100 rounded-2xl px-4 py-3 text-right">
                <p className="text-[10px] font-semibold text-blue-400 uppercase tracking-wide">Next meeting</p>
                <p className="text-sm font-bold text-blue-900 mt-0.5">{nextMeeting.title}</p>
                <p className="text-xs text-blue-600 mt-0.5">
                  {new Date(nextMeeting.startsAt).toLocaleDateString("en-ZA", {
                    weekday: "short", day: "numeric", month: "long",
                  })} · {new Date(nextMeeting.startsAt).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" })}
                </p>
                {nextMeeting.location && (
                  <p className="text-xs text-blue-500 mt-0.5 truncate max-w-[200px]">📍 {nextMeeting.location}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Calendar + list */}
      <div className="max-w-5xl mx-auto px-4 py-8">
        {meetings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 px-6 py-16 text-center">
            <p className="text-4xl mb-3">📅</p>
            <h2 className="text-lg font-bold text-gray-800 mb-1">No meetings scheduled yet</h2>
            <p className="text-sm text-gray-500">Check back soon for upcoming public meetings and council sessions.</p>
          </div>
        ) : (
          <MeetingsCalendar
            meetings={meetings.map((m) => ({
              id: m.id,
              title: m.title,
              type: m.type,
              startsAt: m.startsAt.toISOString(),
              durationMinutes: m.durationMinutes,
              location: m.location,
              virtualLink: m.virtualLink,
              description: m.description,
              agenda: m.agenda,
              status: m.status,
            }))}
          />
        )}
      </div>

      {/* Footer note */}
      <div className="max-w-5xl mx-auto px-4 pb-12">
        <p className="text-xs text-gray-400 text-center">
          All meetings are open to the public unless otherwise noted.
          Contact us at <a href={`tel:${APP_CONFIG.emergencyNumber}`} className="text-blue-500 hover:underline">{APP_CONFIG.emergencyNumber}</a> for more information.
        </p>
      </div>
    </main>
  );
}
