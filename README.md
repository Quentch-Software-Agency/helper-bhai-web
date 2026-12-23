# HelperBhai Web

Responsive marketplace and operations console built with Next.js 16, React, TypeScript, and Tailwind CSS 4. The visual system follows the Flutter app: warm ivory, orange, and deep navy; Inter with a Bangla font fallback; and the supplied SVG and Lottie artwork.

## Run locally

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

### Demo access

- Customer: `01700000000` / `demo1234` (also accepts username `farhana`)
- Helper: `01711223344` / `helper1234` (also accepts username `sabbir.h`)
- Admin console: `admin@helperbhai.com` / `admin1234`
- Demo sign-up OTP: `123456`

Demo changes persist in the current browser using local storage. They do not affect a live backend.

## Supabase setup

The app uses demo mode until both public environment values below are set. Copy `.env.example` to `.env.local` and add the project URL and publishable key from the Supabase project Connect screen:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Apply `supabase/migrations/20261223000100_initial_schema.sql` in the Supabase SQL Editor. The migration creates profiles, categories, tasks, bids, wallet transactions, payment methods, notifications, app settings, row-level security policies, and the escrow task lifecycle RPCs. Categories and initial app settings are seeded by the migration.

Phone OTP must be enabled in Supabase Auth. Configure an SMS provider before using live OTP; no live project or provider credentials are included here.

To grant an operator admin access, first create their Supabase Auth user, then assign `role: admin` in **app metadata** from a trusted admin tool or SQL Editor. Example for a known auth user UUID:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where id = 'replace-with-auth-user-uuid';
```

Sign out and back in after changing app metadata so the user's access token receives the new claim. Admin access is checked on the server and the database also enforces it through RLS. Never place a service-role key in a `NEXT_PUBLIC_` variable or browser code.

Live Supabase mode supports OTP sign-in, task/category reads, task posting, bids, bid acceptance, work completion, escrow release, notifications, admin moderation, and settings. Wallet additions and withdrawals remain unavailable until a payment provider is connected. The local demo login and credentials are only for preview mode.

## Main routes

| Route | Purpose |
| --- | --- |
| `/` | Marketplace, category filters, and open task feed |
| `/login`, `/signup` | Customer authentication and account type |
| `/tasks/[taskId]` | Task details, offers, hiring, and completion |
| `/post`, `/my-tasks` | Create and track task activity |
| `/wallet`, `/notifications`, `/profile` | Wallet, updates, account settings |
| `/admin` | Operations overview |
| `/admin/users`, `/admin/tasks` | Account and listing moderation |
| `/admin/categories`, `/admin/transactions`, `/admin/settings` | Marketplace operations |

## Checks

```bash
pnpm lint
pnpm build
```

## Artwork credits

HelperBhai's Flutter SVG icons, logo, and selected Lottie files are reused in `public/icons`, `public/brand-logo.svg`, and `lib/animations`. See [`third_party/ANIMATIONS.md`](third_party/ANIMATIONS.md) and [`third_party/LICENSE-lucide.txt`](third_party/LICENSE-lucide.txt) for the original credits and license.
