import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/db";
import { auth } from "@/auth";
import { ReportStatus } from "@prisma/client";
import { StaffEditor } from "./StaffEditor";
import { RequestActions } from "./RequestActions";
import { RemovalRequestActions } from "./RemovalRequestActions";
import { InviteForm } from "./InviteForm";
import { parseSkills, getSkillDef } from "@/lib/skills";
import { APP_CONFIG } from "@/lib/config";
import { clearExpiredLeave } from "@/lib/leave";

export const dynamic = "force-dynamic";

const DEPARTMENTS = [
  "Public Works",
  "Traffic & Utilities",
  "Sanitation",
  "Water Utility",
  "Parks & Recreation",
  "Code Enforcement",
  "Animal Services",
  "Facilities Management",
  "General Intake",
];

const ACTIVE_STATUSES: ReportStatus[] = [
  ReportStatus.submitted,
  ReportStatus.in_review,
  ReportStatus.assigned,
];

export default async function AdminStaffPage() {
  await clearExpiredLeave();

  const [session, cookieStore] = await Promise.all([auth(), cookies()]);
  const adminToken = cookieStore.get("admin_token")?.value;
  const isAdmin = session?.user.role === "admin" || adminToken === process.env.ADMIN_TOKEN;
  if (!isAdmin) redirect("/admin/login");

  const [users, pendingRequests, pendingRemovals, existingInvites] = await Promise.all([
    prisma.user.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        department: true,
        skills: true,
        onLeave: true,
        leaveFrom: true,
        leaveTo: true,
        assignedReports: {
          where: { status: { in: ACTIVE_STATUSES } },
          select: { id: true, referenceNumber: true, status: true },
        },
      },
    }),
    prisma.staffRequest.findMany({
      orderBy: { createdAt: "asc" },
      include: { user: { select: { name: true, email: true, image: true } } },
    }),
    prisma.removalRequest.findMany({
      orderBy: { createdAt: "asc" },
      include: { user: { select: { name: true, email: true, image: true } } },
    }),
    prisma.staffInvite.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  const token = process.env.ADMIN_TOKEN ?? "";

  const staffMembers = users.filter((u) => u.role === "staff" || u.role === "admin");
  const regularUsers = users.filter((u) => u.role === "user");

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Staff Management</h1>
            <p className="text-xs text-gray-500 mt-0.5">{APP_CONFIG.municipalityName} — Team</p>
          </div>
          <Link href="/admin" className="text-sm text-blue-600 hover:underline font-medium">← Dashboard</Link>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-8">

        {/* Invite / direct-add */}
        <section>
          <div className="mb-3">
            <h2 className="text-base font-semibold text-gray-800">Invite staff or admin</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Enter an email address — they&apos;ll get the right role the moment they sign in with Google.
              No waiting for approval.
            </p>
          </div>
          <InviteForm existingInvites={existingInvites.map((i) => ({
            id: i.id,
            email: i.email,
            role: i.role,
            department: i.department,
            usedAt: i.usedAt?.toISOString() ?? null,
            createdAt: i.createdAt.toISOString(),
          }))} />
        </section>

        {/* Pending access requests */}
        {pendingRequests.length > 0 && (
          <section>
            <h2 className="text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
              Pending Access Requests
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">
                {pendingRequests.length}
              </span>
            </h2>

            {/* Mobile cards */}
            <div className="sm:hidden space-y-3">
              {pendingRequests.map((req) => (
                <div key={req.id} className="bg-white rounded-2xl border border-orange-200 p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    {req.user.image ? (
                      <Image src={req.user.image} alt="" width={32} height={32} className="rounded-full shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gray-200 shrink-0 flex items-center justify-center text-xs font-bold text-gray-500">
                        {(req.user.name ?? req.user.email)[0].toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900 text-sm truncate">{req.user.name ?? "—"}</p>
                      <p className="text-xs text-gray-500 truncate">{req.user.email}</p>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 text-xs font-semibold">{req.department}</span>
                  </div>
                  {req.message && (
                    <p className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">{req.message}</p>
                  )}
                  <RequestActions requestId={req.id} adminToken={token} />
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block bg-white rounded-2xl border border-orange-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-orange-50 border-b border-orange-100">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Applicant</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Department</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700 hidden md:table-cell">Message</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pendingRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {req.user.image ? (
                            <Image src={req.user.image} alt="" width={28} height={28} className="rounded-full shrink-0" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-gray-200 shrink-0 flex items-center justify-center text-xs font-bold text-gray-500">
                              {(req.user.name ?? req.user.email)[0].toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 truncate text-xs">{req.user.name ?? "—"}</p>
                            <p className="text-xs text-gray-500 truncate">{req.user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800 whitespace-nowrap">{req.department}</td>
                      <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate hidden md:table-cell" title={req.message ?? ""}>
                        {req.message ?? <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <RequestActions requestId={req.id} adminToken={token} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Pending removal requests */}
        {pendingRemovals.length > 0 && (
          <section>
            <h2 className="text-base font-semibold text-gray-800 mb-3 flex items-center gap-2">
              Pending Removal Requests
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-100 text-red-700 text-xs font-bold">
                {pendingRemovals.length}
              </span>
            </h2>

            {/* Mobile cards */}
            <div className="sm:hidden space-y-3">
              {pendingRemovals.map((req) => (
                <div key={req.id} className="bg-white rounded-2xl border border-red-200 p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    {req.user.image ? (
                      <Image src={req.user.image} alt="" width={32} height={32} className="rounded-full shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gray-200 shrink-0 flex items-center justify-center text-xs font-bold text-gray-500">
                        {(req.user.name ?? req.user.email)[0].toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900 text-sm truncate">{req.user.name ?? "—"}</p>
                      <p className="text-xs text-gray-500 truncate">{req.user.email}</p>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-semibold">{req.department}</span>
                  </div>
                  {req.reason && (
                    <p className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">{req.reason}</p>
                  )}
                  <RemovalRequestActions requestId={req.id} adminToken={token} />
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block bg-white rounded-2xl border border-red-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-red-50 border-b border-red-100">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Staff member</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Leaving dept.</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700 hidden md:table-cell">Reason</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pendingRemovals.map((req) => (
                    <tr key={req.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {req.user.image ? (
                            <Image src={req.user.image} alt="" width={28} height={28} className="rounded-full shrink-0" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-gray-200 shrink-0 flex items-center justify-center text-xs font-bold text-gray-500">
                              {(req.user.name ?? req.user.email)[0].toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 truncate text-xs">{req.user.name ?? "—"}</p>
                            <p className="text-xs text-gray-500 truncate">{req.user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800 whitespace-nowrap">{req.department}</td>
                      <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate hidden md:table-cell" title={req.reason ?? ""}>
                        {req.reason ?? <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <RemovalRequestActions requestId={req.id} adminToken={token} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Staff workload overview */}
        {staffMembers.length > 0 && (
          <section>
            <h2 className="text-base font-semibold text-gray-800 mb-3">Staff Availability</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {staffMembers.map((u) => {
                const activeCount = u.assignedReports.length;
                const isAvailable = activeCount === 0 && !u.onLeave;
                return (
                  <div key={u.id} className={`bg-white rounded-2xl border p-4 flex items-center gap-3 ${u.onLeave ? "border-amber-200 bg-amber-50/30" : "border-gray-100"}`}>
                    {u.image ? (
                      <Image src={u.image} alt="" width={40} height={40} className={`rounded-full shrink-0 ${u.onLeave ? "opacity-60" : ""}`} />
                    ) : (
                      <div className={`w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-sm font-bold text-gray-600 shrink-0 ${u.onLeave ? "opacity-60" : ""}`}>
                        {(u.name ?? u.email)[0].toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-gray-900 text-sm truncate">{u.name ?? u.email}</p>
                        {u.onLeave ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-semibold">
                            🏖 On leave
                          </span>
                        ) : isAvailable ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-green-100 text-green-700 text-[10px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                            Available
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            {activeCount} active
                          </span>
                        )}
                        {u.role === "admin" && (
                          <span className="px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-semibold">Admin</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500">
                        {u.department ?? "No department"}
                        {u.onLeave && u.leaveTo && (
                          <span className="ml-1 text-amber-600">
                            · returns {new Date(u.leaveTo).toLocaleDateString(undefined, { dateStyle: "medium" })}
                          </span>
                        )}
                        {u.onLeave && !u.leaveTo && (
                          <span className="ml-1 text-amber-600">· return date not set</span>
                        )}
                      </p>
                      {(() => {
                        const skills = parseSkills(u.skills);
                        if (skills.length === 0) return null;
                        return (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {skills.slice(0, 4).map((sid) => {
                              const def = getSkillDef(sid);
                              if (!def) return null;
                              return (
                                <span key={sid} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-medium">
                                  {def.icon} {def.label}
                                </span>
                              );
                            })}
                            {skills.length > 4 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-400 text-[10px]">
                                +{skills.length - 4} more
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* All users — role editor */}
        <section>
          <h2 className="text-base font-semibold text-gray-800 mb-1">All Users</h2>
          <p className="text-sm text-gray-500 mb-4">
            Assign roles and departments. Staff members only see reports routed to their department.
          </p>
          {users.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-500">
              No users have signed in yet.
            </div>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="sm:hidden space-y-3">
                {users.map((u) => (
                  <StaffEditor
                    key={u.id}
                    layout="card"
                    user={u}
                    departments={DEPARTMENTS}
                    adminToken={token}
                    activeCount={u.assignedReports.length}
                    onLeave={u.onLeave}
                    leaveTo={u.leaveTo?.toISOString() ?? null}
                  />
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden sm:block bg-white rounded-2xl border border-gray-200 overflow-x-auto">
                <table className="w-full text-sm min-w-[640px]">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">User</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Role</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Department</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Workload</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {users.map((u) => (
                      <StaffEditor
                        key={u.id}
                        user={u}
                        departments={DEPARTMENTS}
                        adminToken={token}
                        activeCount={u.assignedReports.length}
                        onLeave={u.onLeave}
                        leaveTo={u.leaveTo?.toISOString() ?? null}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {regularUsers.length > 0 && (
          <p className="text-xs text-gray-400 text-center">
            {regularUsers.length} resident{regularUsers.length !== 1 ? "s" : ""} registered (role: user)
          </p>
        )}
      </div>
    </main>
  );
}
