import { APP_CONFIG } from "./config";

// Simple env-token admin auth. Replace this function with NextAuth or a proper
// auth provider when ready for production multi-user access.
export function isAdminRequest(request: Request): boolean {
  const token = request.headers.get(APP_CONFIG.adminTokenHeader);
  const adminToken = process.env.ADMIN_TOKEN;
  if (!adminToken) return false;
  return token === adminToken;
}

// Cookie-based check for server components / middleware
export function getAdminTokenFromCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/admin_token=([^;]+)/);
  return match ? match[1] : null;
}
