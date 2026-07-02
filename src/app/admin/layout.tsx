import { cookies } from "next/headers";
import { auth } from "@/auth";
import { AdminNav } from "@/components/admin/AdminSidebar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [session, cookieStore] = await Promise.all([auth(), cookies()]);
  const adminToken = cookieStore.get("admin_token")?.value;
  const isAdmin = session?.user.role === "admin" || adminToken === process.env.ADMIN_TOKEN;

  if (!isAdmin) return <>{children}</>;

  return (
    <>
      <AdminNav
        userName={session?.user.name ?? null}
        userEmail={session?.user.email ?? null}
        userImage={session?.user.image ?? null}
        isGoogleAdmin={session?.user.role === "admin"}
      />
      {/* Offset: global header is h-12 (48px), admin mobile sub-bar adds h-10 (40px) */}
      <div className="md:pl-56 pt-10 md:pt-0">
        {children}
      </div>
    </>
  );
}
