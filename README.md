# HelperBhai Web

The website and admin panel for HelperBhai, built with Next.js 16, React 19 and Tailwind CSS 4. It follows the mobile app's screens and flow, with its own look in the logo's navy and orange (see [Design](#design)), and uses the schema in `helper-bhai-backend`; it has no schema of its own.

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
| `/` | Search, categories, district filter, open tasks |
| `/tasks/[taskId]`, `/tasks/[taskId]/edit` | Bids, hiring, progress, payment, disputes, reviews |
| `/post`, `/my-tasks` | Post and track work |
| `/wallet`, `/payment-methods` | Balance, escrow, top up, withdrawals, bKash, Nagad, Rocket, bank and card |
| `/messages`, `/messages/[taskId]` | Chat between a poster and the hired helper, with photos and video |
| `/notifications`, `/support`, `/verify` | Updates, live chat, identity check |
| `/profile` (`/edit`, `/password`, `/phone`), `/people/[id]` | Account and public profiles |
| `/login`, `/signup`, `/forgot-password` | Phone or username sign in |
| `/about`, `/contact`, `/terms`, `/privacy`, `/refund`, `/delivery` | Published policies |
| `/admin` | Overview, users, tasks, disputes, identity, support, withdrawals, payout methods, transactions, earnings, categories, settings, activity log. Staff see the sections they have permission for |

## Where things live

- `lib/api/`: one `Api` interface (`types.ts`) with a `supabase.ts` and a `demo/` implementation. A change in behaviour goes into both.
- `lib/rules.ts`: limits shared with the app. The database enforces them again.
- `lib/i18n/`: `app.en.json` / `app.bn.json` come from the app's ARB files; text only the web needs is in `web.ts` as `[English, Bangla]` pairs.
- `lib/legal.json`: policy text copied from helperbhai.com (version 2026-09-18). Update it when the published policies change.
- `lib/supabase/database.types.ts`: a copy of the backend's `types/database.types.ts`. Copy it again after a schema change.
- `components/`: screens by area. Files under `app/` are thin wrappers.

Pages render in the browser (the session, language and theme live there). The `/admin` layout also checks the role on the server.

## Design

The tokens and shared classes are in `app/globals.css`.

- Each colour has one job. Orange means "act now" (main button, current step, unread, stars); navy marks the deal (price, balance) and whatever is chosen. Text on orange is navy, because white on this orange is too faint to read.
- Lists are rows divided by rules. Where a row has an amount, it sits in a tinted column on the right (`.deal`), like the taka column of a cash memo.
- Navy and orange meet on the logo's 9° slant (`.join`): the Home hero, sign in, the Help Seeker / Helper switch (`.switch`) and task progress (`.steps`).
- `.on-navy` and `.on-orange` recolour an area by re-declaring the variables, so what sits inside adapts by itself. `.paper` goes back to the normal page inside one.
- Anek Bangla for headings, prices, buttons and tabs; Hind Siliguri for text. Both cover Bangla and Latin.
- 4px corners, no gradients or glows, and one shadow, for dialogs and the menu.

## Phone layout

Below Tailwind's `md` (768px) page bodies follow the Flutter app (title rows, sheets and a sticky main action), under the same site header as wide screens. Below `lg` (1024px) the header's links and settings are in a hamburger menu; there is no bottom bar. There is no footer at any width, so lists can scroll endlessly: policy links, contact details, the licence line and "How it works" are in the header's menu (`SiteMenu`). On phone Home the header is navy and runs into the greeting, and the search box docks into it on scroll (`PhoneHeader` in `components/task/home.tsx`).

- Small differences are `max-md:` classes. Where the structure differs, components read `usePhone()` from `components/providers.tsx`; state and mutations stay in the parent so both layouts share them.
- Wrap a new screen in `Screen` (`components/shell/shell.tsx`). It draws `PageHeader` on wide screens and the app's title row on phones.
- The admin console shares the colours, type and rows but keeps its own layout: `usePhone()` is false under `/admin`, and `data-ui="admin"` in `app/globals.css` only quietens outline buttons and hides the sheet handle.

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

**Changing the Terms or Privacy Policy:** edit `lib/legal.json`, raise `policyVersion` in `lib/policy.ts`, deploy, then in `/admin/settings` press "Ask everyone to accept version N".

## Artwork credits

Icons are from Phosphor (see [`third_party/ICONS.md`](third_party/ICONS.md)). The logo and Lottie animations are the app's; see [`third_party/ANIMATIONS.md`](third_party/ANIMATIONS.md).
