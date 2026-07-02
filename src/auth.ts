import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  pages: {
    signIn: "/signin",
  },
  providers: [
    Google({
      authorization: {
        params: { prompt: "select_account" },
      },
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      if (!user.email || !user.id) return true;

      const email = user.email.toLowerCase();

      // 1. Auto-promote to admin if email is in ADMIN_EMAILS env var
      if (ADMIN_EMAILS.includes(email)) {
        await prisma.user.update({
          where: { id: user.id },
          data: { role: "admin" },
        }).catch(() => null);
        return true;
      }

      // 2. Auto-promote via staff invite (admin-initiated onboarding)
      const invite = await prisma.staffInvite.findUnique({
        where: { email: user.email },
      });

      if (invite && !invite.usedAt) {
        const expired = invite.expiresAt && invite.expiresAt < new Date();
        if (!expired) {
          await prisma.$transaction([
            prisma.user.update({
              where: { id: user.id },
              data: {
                role: invite.role,
                department: invite.department ?? null,
                skills: invite.skills ?? null,
              },
            }),
            prisma.staffInvite.update({
              where: { id: invite.id },
              data: { usedAt: new Date(), usedById: user.id },
            }),
          ]);
        }
      }

      return true;
    },

    session({ session, user }) {
      const u = user as typeof user & { role: string; department: string | null };
      session.user.id = u.id;
      session.user.role = u.role as "user" | "staff" | "admin";
      session.user.department = u.department;
      return session;
    },
  },
});
