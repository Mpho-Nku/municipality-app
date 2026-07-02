import { auth } from "@/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PortalPage() {
  const session = await auth();

  if (!session) redirect("/signin?callbackUrl=/portal");

  switch (session.user.role) {
    case "admin":
      redirect("/admin");
    case "staff":
      redirect("/staff");
    default:
      redirect("/resident");
  }
}
