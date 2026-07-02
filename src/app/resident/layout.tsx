import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { UserNav } from "@/components/user/UserNav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session) redirect("/signin?callbackUrl=/resident");
  if (session.user.role === "admin") redirect("/admin");
  if (session.user.role === "staff") redirect("/staff");

  return (
    <>
      <UserNav
        userName={session.user.name}
        userEmail={session.user.email}
        userImage={session.user.image}
      />
      {/* Offset for desktop sidebar + mobile top bar */}
      <div className="md:ml-56 pt-10 md:pt-0 min-h-screen bg-gray-50">
        {children}
      </div>
    </>
  );
}
