"use client";
import { useState } from "react";

export interface CalMeeting {
  id: string;
  title: string;
  type: string;
  startsAt: string;
  durationMinutes: number | null;
  location: string | null;
  virtualLink: string | null;
  description: string;
  agenda: string | null;
  status: string;
}

const TYPE_CONFIG: Record<string, { label: string; icon: string; dot: string; badge: string }> = {
  council_meeting:   { label: "Council Meeting",   icon: "🏛️", dot: "bg-blue-500",   badge: "bg-blue-100 text-blue-700" },
  public_hearing:    { label: "Public Hearing",    icon: "⚖️", dot: "bg-purple-500", badge: "bg-purple-100 text-purple-700" },
  community_forum:   { label: "Community Forum",   icon: "👥", dot: "bg-green-500",  badge: "bg-green-100 text-green-700" },
  budget_discussion: { label: "Budget Discussion", icon: "💰", dot: "bg-amber-500",  badge: "bg-amber-100 text-amber-700" },
  town_hall:         { label: "Town Hall",         icon: "🏟️", dot: "bg-teal-500",   badge: "bg-teal-100 text-teal-700" },
  planning_session:  { label: "Planning Session",  icon: "📋", dot: "bg-indigo-500", badge: "bg-indigo-100 text-indigo-700" },
  other:             { label: "Other",             icon: "📅", dot: "bg-gray-400",   badge: "bg-gray-100 text-gray-600" },
};

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" });
}

function fmtFull(iso: string) {
  return new Date(iso).toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function fmtDuration(mins: number | null) {
  if (!mins) return null;
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60), m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

interface Props {
  meetings: CalMeeting[];
}

export function MeetingsCalendar({ meetings }: Props) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-indexed
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1); }
    else setViewMonth((m) => m - 1);
    setSelectedDay(null);
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1); }
    else setViewMonth((m) => m + 1);
    setSelectedDay(null);
  }

  // Calendar grid — first cell is the weekday of the 1st
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  // Index meetings by day-of-month for this view month/year
  const byDay: Record<number, CalMeeting[]> = {};
  for (const m of meetings) {
    const d = new Date(m.startsAt);
    if (d.getFullYear() === viewYear && d.getMonth() === viewMonth) {
      const day = d.getDate();
      if (!byDay[day]) byDay[day] = [];
      byDay[day].push(m);
    }
  }

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  // Pad to full weeks
  while (cells.length % 7 !== 0) cells.push(null);

  // Meetings to show: selected day's meetings, or all upcoming
  const upcomingAll = meetings
    .filter((m) => new Date(m.startsAt) >= today)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  const selectedMeetings = selectedDay !== null
    ? (byDay[selectedDay] ?? []).sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    : null;

  const displayMeetings = selectedMeetings ?? upcomingAll;
  const displayLabel = selectedDay !== null
    ? new Date(viewYear, viewMonth, selectedDay).toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long" })
    : "Upcoming meetings";

  return (
    <div className="grid md:grid-cols-[340px_1fr] gap-6 items-start">
      {/* ── Calendar grid ── */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {/* Month navigation */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-500">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <h2 className="text-sm font-bold text-gray-900">{MONTHS[viewMonth]} {viewYear}</h2>
          <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-500">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-gray-50">
          {DAYS.map((d) => (
            <div key={d} className="py-2 text-center text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{d}</div>
          ))}
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7">
          {cells.map((day, idx) => {
            if (day === null) return <div key={`empty-${idx}`} className="h-10" />;
            const isToday = day === today.getDate() && viewMonth === today.getMonth() && viewYear === today.getFullYear();
            const hasMeetings = Boolean(byDay[day]?.length);
            const isSelected = selectedDay === day;
            const dots = (byDay[day] ?? []).slice(0, 3);

            return (
              <button
                key={day}
                onClick={() => setSelectedDay(isSelected ? null : day)}
                className={`relative h-10 flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors rounded-lg mx-0.5 my-0.5
                  ${isSelected ? "bg-blue-600 text-white" : isToday ? "bg-blue-50 text-blue-700 font-bold" : "text-gray-700 hover:bg-gray-50"}
                `}
              >
                <span>{day}</span>
                {hasMeetings && !isSelected && (
                  <div className="flex gap-0.5">
                    {dots.map((m, i) => {
                      const dot = TYPE_CONFIG[m.type]?.dot ?? "bg-gray-400";
                      return <span key={i} className={`w-1 h-1 rounded-full ${dot}`} />;
                    })}
                  </div>
                )}
                {hasMeetings && isSelected && (
                  <div className="flex gap-0.5">
                    {dots.map((_, i) => <span key={i} className="w-1 h-1 rounded-full bg-white/60" />)}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="px-4 py-3 border-t border-gray-50 flex flex-wrap gap-x-4 gap-y-1">
          {Object.entries(TYPE_CONFIG).slice(0, 4).map(([, cfg]) => (
            <div key={cfg.label} className="flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
              <span className="text-[10px] text-gray-500">{cfg.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Meeting list ── */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-800">{displayLabel}</h3>
          {selectedDay !== null && (
            <button onClick={() => setSelectedDay(null)} className="text-xs text-blue-600 hover:underline">Show all upcoming</button>
          )}
        </div>

        {displayMeetings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 px-5 py-10 text-center">
            <p className="text-sm text-gray-400">
              {selectedDay !== null ? "No meetings on this day." : "No upcoming meetings scheduled."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayMeetings.map((m) => {
              const cfg = TYPE_CONFIG[m.type] ?? TYPE_CONFIG.other;
              const isExpanded = expandedId === m.id;
              const dur = fmtDuration(m.durationMinutes);
              const isPast = new Date(m.startsAt) < today;

              return (
                <div key={m.id} className={`bg-white rounded-2xl border overflow-hidden transition-all ${isPast ? "opacity-60 border-gray-100" : "border-gray-100 hover:border-blue-200 hover:shadow-sm"}`}>
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : m.id)}
                    className="w-full text-left"
                  >
                    <div className="flex items-start gap-3 px-4 py-3.5">
                      {/* Date column */}
                      <div className="shrink-0 text-center w-10">
                        <p className="text-xs font-bold text-blue-600">{new Date(m.startsAt).toLocaleDateString("en-ZA", { month: "short" }).toUpperCase()}</p>
                        <p className="text-xl font-extrabold text-gray-900 leading-none">{new Date(m.startsAt).getDate()}</p>
                        <p className="text-[10px] text-gray-400">{new Date(m.startsAt).toLocaleDateString("en-ZA", { weekday: "short" })}</p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${cfg.badge}`}>
                                {cfg.icon} {cfg.label}
                              </span>
                              {m.status === "cancelled" && (
                                <span className="text-[10px] font-semibold text-red-600 bg-red-50 px-1.5 py-0.5 rounded-full">Cancelled</span>
                              )}
                            </div>
                            <p className="font-semibold text-gray-900 text-sm mt-1 leading-snug">{m.title}</p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {fmtTime(m.startsAt)}{dur ? ` · ${dur}` : ""}
                              {m.location ? ` · 📍 ${m.location}` : ""}
                            </p>
                          </div>
                          <svg className={`w-4 h-4 text-gray-300 shrink-0 transition-transform mt-1 ${isExpanded ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="6 9 12 15 18 9" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 border-t border-gray-50 pt-3 space-y-3">
                      <p className="text-sm text-gray-700 leading-relaxed">{m.description}</p>

                      {m.agenda && (
                        <div>
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Agenda</p>
                          <pre className="text-xs text-gray-700 whitespace-pre-wrap font-sans bg-gray-50 rounded-xl px-3 py-2.5 leading-relaxed">{m.agenda}</pre>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        {m.location && (
                          <div className="flex items-center gap-1.5 text-xs text-gray-600 bg-gray-50 rounded-xl px-3 py-1.5">
                            <svg className="w-3.5 h-3.5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                              <circle cx="12" cy="10" r="3" />
                            </svg>
                            {m.location}
                          </div>
                        )}
                        {m.virtualLink && (
                          <a
                            href={m.virtualLink}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1.5 text-xs text-blue-600 bg-blue-50 rounded-xl px-3 py-1.5 font-medium hover:bg-blue-100 transition-colors"
                          >
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                              <path d="M15 10l4.553-2.069A1 1 0 0 1 21 8.82v6.362a1 1 0 0 1-1.447.89L15 14M3 8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z" />
                            </svg>
                            Join online
                          </a>
                        )}
                        <div className="flex items-center gap-1.5 text-xs text-gray-500 bg-gray-50 rounded-xl px-3 py-1.5">
                          <svg className="w-3.5 h-3.5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                            <line x1="16" y1="2" x2="16" y2="6" />
                            <line x1="8" y1="2" x2="8" y2="6" />
                            <line x1="3" y1="10" x2="21" y2="10" />
                          </svg>
                          {fmtFull(m.startsAt)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
