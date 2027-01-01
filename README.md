# HelperBhai Web

The website and admin panel for HelperBhai, built with Next.js 16, React 19 and Tailwind CSS 4. It follows the mobile app's design and screens and uses the schema in `helper-bhai-backend`; it has no schema of its own.

## Run locally

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

## Demo mode

Without Supabase keys the site is a demo: sample data lives in the browser's local storage, the backend's rules are imitated, and no real money moves. Clear the site's storage to start again.

| Account | Phone | Password |
| --- | --- | --- |
| Poster (username `demo`) | `01700000000` | `demo1234` |
| Helper (`rahim`) | `01800000000` | `helper1234` |
| Admin (`admin`) | `01900000000` | `admin1234` |
| Staff (`staff`, demo only) | `01600000000` | `staff1234` |

SMS codes in demo mode are `123456`.

## Connect the backend

Copy `.env.example` to `.env.local` and set the project URL and publishable key:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

The database, storage buckets, edge functions (`sign-in-username`, `send-sms`) and Auth settings are all set up from `helper-bhai-backend`; see its README. Admin and staff access come from `profile_private.is_admin` / `is_staff`. The first admin is set in the Supabase SQL editor, later ones from `/admin/users`.

**Supabase mode has been type-checked against the backend but not yet run against a real project.** Before launch, walk through sign up, sign in, posting with photos, bidding, escrow, a dispute, support chat and each admin section, and turn off test top-up and on-screen SMS codes in `/admin/settings`.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Homepage: hero and task search, services, company information, FAQ, contact |
| `/browse` | Open tasks, searched and filtered by category, district, distance and budget, sorted by date, budget or bids; the filters are in the URL. Left out of the navbar in seeker mode |
| `/tasks/[taskId]`, `/tasks/[taskId]/edit` | Bids, hiring, progress, payment, disputes, reviews |
| `/post`, `/my-tasks` | Post and track work; `/post` is left out of the navbar in helper mode |
| `/wallet`, `/payment-methods` | Balance, escrow, top up, withdrawals, bKash, Nagad, Rocket, bank and card |
| `/messages`, `/messages/[taskId]` | Chat between a poster and the hired helper, with photos and video |
| `/notifications`, `/support`, `/verify` | Updates, live chat, identity check |
| `/profile` (`/edit`, `/password`, `/phone`), `/people/[id]` | Account and public profiles |
| `/login`, `/signup`, `/forgot-password` | Phone or username sign in |
| `/about`, `/contact`, `/terms`, `/privacy`, `/refund`, `/delivery` | Published policies |
| `/admin` | Overview, users, tasks, disputes, identity, support, withdrawals, payout methods, transactions, earnings, categories, policies, settings, activity log. Staff see the sections they have permission for |

## Where things live

- `lib/api/`: one `Api` interface (`types.ts`) with a `supabase.ts` and a `demo/` implementation. A change in behaviour goes into both.
- `lib/rules.ts`: limits shared with the app. The database enforces them again.
- `lib/i18n/`: `app.en.json` / `app.bn.json` come from the app's ARB files; text only the web needs is in `web.ts` as `[English, Bangla]` pairs.
- `lib/legal.json`: the policy text the site started with (version 2026-09-18) and the footer's contact details. The published text is in the database (`policy_versions`); the file's pages only seed demo mode.
- `lib/supabase/database.types.ts`: a copy of the backend's `types/database.types.ts`. Copy it again after a schema change.
- `components/`: screens by area. Files under `app/` are thin wrappers.

Pages render in the browser (the session, language and theme live there). The `/admin` layout also checks the role on the server.

## Phone layout

Below Tailwind's `md` (768px) page bodies follow the Flutter app (title rows, sheets and a sticky main action), under the same site header as wide screens. Below `lg` (1024px) the header's links and settings are in a hamburger menu; there is no bottom bar. Home (`components/home/home.tsx`) is a business homepage with one responsive layout, not the app's home screen. It and the policy pages end in a footer (`SiteFooter` in `components/shell/shell.tsx`). Other pages have none, so lists can scroll endlessly.

- Small differences are `max-md:` classes. Where the structure differs, components read `usePhone()` from `components/providers.tsx`; state and mutations stay in the parent so both layouts share them.
- Wrap a new screen in `Screen` (`components/shell/shell.tsx`). It draws `PageHeader` on wide screens and the app's title row on phones.
- The admin console keeps its own look: `usePhone()` is false under `/admin`, and `data-ui="admin"` in `app/globals.css` resets the button, chip, badge and card variables.

## Design and motion

The customer pages use depth, soft glows and frosted glass; `/admin` keeps its flat, quiet look (`data-ui="admin"`). The shared pieces are in `app/globals.css` and `components/ui/motion.tsx`:

- `card` carries the shadow. `glass` frosts a surface; keep it to two or three layers on screen and never on list rows.
- `<Reveal>` fades content up when scrolled to, `<SlidingPill>` is the highlight that glides between tabs, `enter` animates the first screen of a page.
- `Screen` crossfades between pages (`<PageTransition>`), and a post's photo grows into the task page. Browser Back does not animate.
- Do not leave `transform`, `filter` or `backdrop-filter` on a wrapper around `fixed` content, or it is positioned against the wrapper.
- Everything respects `prefers-reduced-motion` and `prefers-reduced-transparency`.

## Checks

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```

There is no test runner.

## Not included

- shurjoPay: the backend has no gateway yet, so top up uses `dev_top_up` and shows as unavailable when that is turned off.
- Browser push notifications and video calls.

**Changing a policy page:** in `/admin/policies`, edit the text and publish a new version. No deploy is needed. Turn on "Ask everyone to accept again" for real changes. Footer and home contact details still come from `lib/legal.json`.

## Artwork credits

Icons are from Phosphor (see [`third_party/ICONS.md`](third_party/ICONS.md)). The logo and Lottie animations are the app's; see [`third_party/ANIMATIONS.md`](third_party/ANIMATIONS.md). The homepage photos are stock photos from Pexels; see [`third_party/PHOTOS.md`](third_party/PHOTOS.md).
