# ToySwap

**Give toys a second life.** ToySwap is an open-source, community toy-swapping platform: families list the toys their children have outgrown, browse what other families have, and arrange swaps instead of buying new.

Built with Next.js 15, React 19, TypeScript, Tailwind CSS and Supabase.

[![CI](https://github.com/Corvynix/ToySwap/actions/workflows/ci.yml/badge.svg)](https://github.com/Corvynix/ToySwap/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## Why

Children outgrow toys in months. Most of them end up in a closet or a landfill while another family buys the same thing new. ToySwap is a small, self-hostable marketplace for passing toys along locally — no fees, no shipping network, just families and a swap request.

## Features

- **Browse and search** a feed of available toys, filterable by category and sortable by recency.
- **List a toy** with photos. Images are compressed in the browser before upload and stored in Supabase Storage through signed URLs.
- **Swap requests** — request a toy from its page; owners accept, reject or complete requests from their profile.
- **Profiles** — your listings, your swaps, and your account details.
- **Admin dashboard** — platform stats, user role management and an audit log of admin actions.
- **Security by default** — row level security on every table, role checks in middleware, and an admin audit log.
- **Works without a backend** — with no environment variables the app runs on a mock client, so you can explore the UI with zero setup.

## Tech stack

| Layer     | Choice                                                       |
| --------- | ------------------------------------------------------------ |
| Framework | Next.js 15 (App Router), React 19, TypeScript                 |
| Styling   | Tailwind CSS, Framer Motion                                   |
| Data      | Supabase — Postgres, Auth, Storage, Realtime                  |
| Server    | Netlify Functions (signed uploads, admin checks, analytics)   |
| Testing   | Jest (unit), Playwright (smoke)                               |

## Quick start

```bash
git clone https://github.com/Corvynix/ToySwap.git
cd ToySwap
npm install
npm run dev
```

Open <http://localhost:3000>. Without environment variables the app renders with empty data and auth is disabled — enough to work on layout and UI. Follow the steps below for the real thing.

Requires Node.js 18.18+ (20 recommended).

### Full setup with Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor. It creates the tables, indexes, triggers and RLS policies.
3. Copy `.env.example` to `.env.local` and fill in your project URL and keys.
4. Create a **public** storage bucket named `toys` (10 MB limit, `image/jpeg,image/png,image/webp`). See [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md) for the policies.
5. Create the first admin:

   ```bash
   FIRST_ADMIN_EMAIL=you@example.com npm run seed:admin
   ```

6. Restart `npm run dev`.

Photo uploads are served by a Netlify Function, so they only work when deployed to Netlify (or when you run the functions locally with the Netlify CLI). Everything else works on any Node host.

## Environment variables

| Variable                        | Required | Purpose                                              |
| ------------------------------- | :------: | ---------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      |    no    | Supabase project URL. Omit to run on mock data.      |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` |    no    | Supabase anon key. Omit to run on mock data.         |
| `SUPABASE_SERVICE_ROLE_KEY`     |   yes\*  | Server-side only — seeding, signed uploads, admin checks. |
| `NEXT_PUBLIC_APP_URL`           |    no    | Absolute URL, defaults to `http://localhost:3000`.   |
| `FIRST_ADMIN_EMAIL`             |    no    | Email used by `npm run seed:admin`.                  |
| `FIRST_ADMIN_PASSWORD`          |    no    | Password for the seeded admin.                       |

\* Required for backend features. Never expose the service role key to the browser.

## Scripts

| Command              | Description                                  |
| -------------------- | -------------------------------------------- |
| `npm run dev`        | Start the dev server on port 3000            |
| `npm run build`      | Production build                             |
| `npm start`          | Serve the production build                   |
| `npm run lint`       | ESLint                                       |
| `npm run type-check` | `tsc --noEmit`                               |
| `npm test`           | Jest unit tests                              |
| `npm run test:e2e`   | Playwright smoke tests (starts the dev server) |
| `npm run seed:admin` | Create the first admin user                  |

## Project structure

```
app/                    App Router routes
  auth/                 sign-in and sign-up
  feed/                 browse available toys
  toys/[id]/            toy detail and swap request
  toys/new/             create a listing
  profile/              your toys and swaps
  admin/                admin dashboard and user management
src/
  components/           Header, AuthProvider, AuthForm
  lib/supabase/         browser, server and middleware clients
  locales/              Arabic and English translation strings
supabase/schema.sql     tables, RLS policies, triggers
netlify/functions/      signed upload, admin check, analytics
__tests__/  tests/      Jest unit tests, Playwright smoke tests
```

The app deliberately falls back to a mock Supabase client when `NEXT_PUBLIC_SUPABASE_*` is missing (`src/lib/supabase/client.ts`). That is what makes `npm run dev` work on a fresh clone, and it is covered by a unit test.

## Security

- Every table has row level security; policies live next to the schema.
- Admin routes are gated in `src/lib/supabase/middleware.ts` and re-checked server-side in `netlify/functions/admin-check.js`.
- The service role key is only read in Netlify Functions and scripts, never in client code.

To report a vulnerability, follow [`SECURITY.md`](SECURITY.md) — please do not open a public issue.

## Contributing

Contributions are welcome. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) first. Good starting points are issues labelled `good first issue`.

## Roadmap

- Wire up the included i18n scaffolding (English/Arabic, RTL) in the app shell
- Replace the Netlify-only upload function with a Next.js route handler
- Email notifications for new swap requests
- Coverage for the swap state machine

## License

[MIT](LICENSE)
