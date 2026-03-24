# PulsePredict — Live prediction events (demo platform)

Production-style prototype: **Next.js 14 (App Router)**, **TypeScript**, **Tailwind**, **shadcn-style UI**, **Framer Motion**, **Zustand-ready** (minimal store usage), **Zod**, **Supabase Auth + Postgres + Realtime**.

## Quick start

```bash
npm install
cp .env.example .env.local
# Fill NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

Apply the database schema (SQL editor or Supabase CLI):

- Migration: [`supabase/migrations/20260323120000_init.sql`](supabase/migrations/20260323120000_init.sql)
- Optional seed: [`supabase/seed.sql`](supabase/seed.sql)

### Admin user

After signing up, run in SQL editor:

```sql
update public.profiles set is_admin = true where id = 'YOUR_USER_UUID';
```

### Realtime

Ensure **Realtime** is enabled for: `matches`, `match_events`, `predictions`, `notifications`, `event_detections` (migration adds them to `supabase_realtime` publication).

## Deploy (Vercel)

Full checklist: **[docs/VERCEL.md](docs/VERCEL.md)**.

1. In the Vercel project → **Settings → Environment Variables**, add **`NEXT_PUBLIC_SUPABASE_URL`** and **`NEXT_PUBLIC_SUPABASE_ANON_KEY`** (same values as `.env.local`), for **Production** (and Preview if you use branch deploys).
2. **Redeploy** after saving env vars (Deployments → … → Redeploy).
3. In **Supabase → Authentication → URL Configuration**, set **Site URL** to your Vercel URL and add **Redirect URLs** `https://YOUR_APP.vercel.app/**` (and optionally `https://*.vercel.app/**` for previews).

Without steps 1–3, the live site will show the Supabase setup banner and auth will not work.

## Routes

| Path | Description |
|------|-------------|
| `/` | Landing |
| `/auth` | Sign in / sign up + onboarding |
| `/dashboard` | KPIs, live matches, AI tip |
| `/live/[matchId]` | Stream mock, timeline, predictions, AI assistant + **AI Demo detection** |
| `/leaderboard` | Rankings (daily/weekly/season UI) |
| `/tournaments` | Filters + ladder links |
| `/profile/[userId]` | Analytics, coach copy, badges |
| `/admin` | Operator console (requires `is_admin`) |

## Architecture notes

- **Domain**: [`src/domain`](src/domain) — types, Zod schemas, scoring engine, AI service (deterministic, model-ready).
- **Settlement**: [`src/lib/settle-predictions.ts`](src/lib/settle-predictions.ts) — invoked from Admin when pushing a ground-truth event.
- **AI detection**: clearly labeled **AI Demo / Simulated detection** in UI; stored with `pipeline_status = demo_simulated`.

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run lint` — ESLint
