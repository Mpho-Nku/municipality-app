# CityReport

A 311-style municipal service reporting platform. Residents report non-emergency issues (potholes, broken streetlights, illegal dumping, water leaks, etc.) through a guided multi-step form. All categorization is rule-based — **no AI, no LLM, no external inference costs.**

## Features

- 7-step guided report form (mobile-first)
- Rule-based categorizer routes reports to the correct department
- Emergency interstitial for life-threatening keywords
- Leaflet + OpenStreetMap — free, no API key
- Photo upload with client-side resize (1280px JPEG)
- Public status tracking by reference number
- Admin dashboard with map view, filters, and status updates
- Simple env-token admin auth (replace with NextAuth for multi-user)

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS v4 |
| Database | PostgreSQL via Prisma (Neon/Supabase free tier) |
| Local fallback | SQLite (change `provider` in `prisma/schema.prisma`) |
| Maps | Leaflet + OpenStreetMap |
| Photo storage | Supabase Storage (local disk fallback) |
| Validation | Zod |
| Tests | Vitest |

## Setup (local development)

### 1. Clone and install

```bash
git clone <repo-url>
cd city-report
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
# Edit .env.local — set DATABASE_URL and ADMIN_TOKEN at minimum
```

### 3a. Database: Neon/Supabase (recommended)

1. Create a free database at [neon.tech](https://neon.tech) or [supabase.com](https://supabase.com)
2. Copy the connection string to `DATABASE_URL` in `.env.local`
3. Run migrations and seed:

```bash
npm run db:migrate
npm run db:seed
```

### 3b. Database: Local SQLite (zero accounts needed)

Edit `prisma/schema.prisma` — change the datasource `provider`:
```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

Set in `.env.local`:
```
DATABASE_URL="file:./dev.db"
```

Then migrate and seed:
```bash
npm run db:migrate
npm run db:seed
```

### 4. Run the dev server

```bash
npm run dev
```

- App: [http://localhost:3000](http://localhost:3000)
- Admin: [http://localhost:3000/admin](http://localhost:3000/admin) — sign in with `ADMIN_TOKEN` from `.env.local`

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL or SQLite connection string |
| `ADMIN_TOKEN` | Yes | Admin dashboard access token |
| `SUPABASE_URL` | No | Supabase project URL (for photo storage) |
| `SUPABASE_SERVICE_KEY` | No | Supabase service role key |
| `NEXT_PUBLIC_CITY_NAME` | No | Municipality name (default: Johannesburg) |
| `NEXT_PUBLIC_EMERGENCY_NUMBER` | No | Emergency phone number (default: 10111) |
| `NEXT_PUBLIC_MAP_LAT` | No | Map centre latitude |
| `NEXT_PUBLIC_MAP_LNG` | No | Map centre longitude |
| `NEXT_PUBLIC_MAP_ZOOM` | No | Map default zoom level |

## Running tests

```bash
npm test
```

28 unit tests cover every category of the rule-based categorizer and the emergency keyword path.

## Deployment

### Option A: Vercel + Neon (free, recommended)

**Cost: $0/month + ~$10–15/year for a custom domain. No per-request AI costs — ever.**

1. Push the repo to GitHub.
2. Create a free [Neon](https://neon.tech) database and copy its connection string.
3. Import the repo at [vercel.com/new](https://vercel.com/new).
4. Add environment variables in the Vercel dashboard.
5. Deploy. Vercel runs `prisma generate && next build` automatically.
6. Run migrations once via Neon's SQL editor or `npx prisma migrate deploy`.

**Custom domain:** In Vercel → Settings → Domains, add your domain. Point your DNS CNAME to `cname.vercel-dns.com`. Domain costs ~$10–15/yr.

### Option B: Netlify + Supabase (free)

1. Create a free [Supabase](https://supabase.com) project. Use the direct DB URL for `DATABASE_URL`.
2. Import the repo at [app.netlify.com](https://app.netlify.com).
3. Set build command: `prisma generate && next build`
4. For photos, set `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` and create a public bucket named `city-report-photos`.

### Option C: Self-hosted (zero accounts)

```bash
npm install
cp .env.example .env.local
# Use SQLite: DATABASE_URL="file:./dev.db"
npm run db:migrate
npm run build
npm start
```

Photos save to `public/uploads/` on disk. Reverse proxy with Nginx or Caddy.

**Only paid item across all options: a custom domain (~$10–15/year).**

## Customising for your city

- **Municipality name / emergency number / map centre:** edit `.env.local`
- **Department names:** edit the `department` fields in `src/lib/categories.ts`
- **Keyword rules:** extend the arrays in `src/lib/categorize.ts` — run `npm test` after
- **Categories:** add/remove entries in `src/lib/categories.ts` and update `CategorySchema` in `src/lib/validations.ts`

## Adding real auth (future)

The admin is protected by a single shared env token. Places marked `// REPLACE WITH: NextAuth` show where to wire in [NextAuth.js](https://next-auth.js.org) for multi-user access.

## Privacy

- No third-party analytics shipping PII
- No external AI calls with report content — categorization runs entirely on your server
- Reporter contact details are never returned by the public status API
- Anonymous reporting is fully supported
