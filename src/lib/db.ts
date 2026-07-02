import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

/**
 * DATABASE SETUP
 *
 * Development (SQLite):
 *   DATABASE_URL="file:./dev.db"          ← already set in .env
 *
 * Production (PostgreSQL — required for 400k+ users):
 *   1. Set DATABASE_URL="postgresql://user:pass@host:5432/db?sslmode=require"
 *   2. Change schema.prisma datasource provider to "postgresql"
 *   3. Replace the adapter below with PrismaAdapterPg (already installed):
 *
 *      import { PrismaPg } from "@prisma/adapter-pg";
 *      import { Pool } from "pg";
 *      const pool = new Pool({ connectionString: url, max: 10 });
 *      const adapter = new PrismaPg(pool);
 *
 *   4. For serverless (Vercel/Railway), wrap the pool with Prisma Accelerate
 *      or use PgBouncer to cap connection count at the database level.
 *
 * Recommended providers for 400k users:
 *   - Neon (neon.tech) — serverless PostgreSQL, scales to zero, free tier
 *   - Supabase — PostgreSQL + built-in connection pooler (pgBouncer)
 *   - Railway / Render — managed PostgreSQL, simple setup
 */
function createPrismaClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");

  // Auto-detect SQLite vs PostgreSQL from the connection string
  if (url.startsWith("postgresql://") || url.startsWith("postgres://")) {
    // PostgreSQL path — dynamically import the pg adapter so SQLite
    // installs don't need the pg package at runtime.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaPg } = require("@prisma/adapter-pg");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool } = require("pg");
    const pool = new Pool({
      connectionString: url,
      max: 10,              // max concurrent connections per instance
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
    return new PrismaClient({
      adapter: new PrismaPg(pool),
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }

  // SQLite (development default)
  const adapter = new PrismaBetterSqlite3({ url });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

// In dev, preserve the client across HMR reloads to avoid connection exhaustion
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
