import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role: "user" | "staff" | "admin";
      department: string | null;
    };
  }

  interface User {
    role: "user" | "staff" | "admin";
    department: string | null;
  }
}
