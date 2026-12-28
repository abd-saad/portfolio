# Portfolio

Personal portfolio of Abdullah Saad, live at <https://abd-saad.vercel.app>.

Built with Next.js (App Router), React, Tailwind CSS and TypeScript. Content lives in Supabase and is edited there, not in this repository. Resend delivers contact-form messages, Sentry collects errors from the Vercel deployments (not from a local machine), and Vercel hosts the site.

## What is in the site

- **Homepage** made of sections (hero, skills, experience, projects, writing, certifications, contact). Each section can be switched on or off in the `home_sections` table; a section that is off shows a "coming soon" block.
- **Writing** at `/writing`: case studies and articles in one list. It stands for two rows of `home_sections`, `solutions` and `blog`, and each row's switch decides whether that type is included. It takes the place of the first row that is on and the title of the `blog` row when that is on. With nothing to list it shows "coming soon".
- **Articles** at `/blog/[slug]`, written in Markdown.
- **Case studies** at `/solutions/[slug]`, built from Markdown, image, Excalidraw and Draw.io blocks.
- **Contact form** that emails the site owner.
- **Private files** (résumé, certification badges) served through short-lived signed links. See [docs/storage.md](docs/storage.md).

## Getting started

Requires Node.js 22 or later and pnpm.

```bash
pnpm install
pnpm dev
```

Then open <http://localhost:3000>.

### Environment variables

Create `.env.local` in the project root. The app refuses to start if any required variable is missing (`src/lib/env.ts`).

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Public key for reading published content |
| `SUPABASE_SECRET_KEY` | yes | Server-only key for signing Storage links. Never expose it to the browser |
| `CONTACT_EMAIL` | yes | Address that receives contact-form messages |
| `RESEND_API_KEY` | yes | Resend key used to send those messages |
| `SENTRY_DSN` | yes | Sentry project DSN |
| `SENTRY_AUTH_TOKEN` | build only | Lets the build upload source maps to Sentry. The site runs without it |
| `RESEND_EMAIL_FROM` | no | Sender address, once a domain is verified in Resend |
| `NEXT_PUBLIC_SENTRY_DSN` | no | DSN for the browser; defaults to `SENTRY_DSN` |
| `GOOGLE_SITE_VERIFICATION` | no | Google Search Console token; adds the ownership meta tag. Read at build time, so redeploy after setting it |
| `NEXT_PUBLIC_SITE_URL` | no | Public address of the site, used for canonical URLs, the sitemap and structured data; defaults to `https://abd-saad.vercel.app` |

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Build for production |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Check types with TypeScript |
| `pnpm test` | Run the tests (no database or secrets needed) |
| `pnpm gen-types` | Regenerate `src/types/supabase.d.ts` from the Supabase schema |

## How content updates reach the site

Pages are built ahead of time and cached for up to an hour (Next.js Cache Components; the database queries in `src/services/` are cached with `unstable_cache`, which keeps its entries across deployments). When a row changes in Supabase, a database trigger records which part of the site is affected and calls `/api/revalidate`, which clears that part of the cache so the change appears right away. The triggers are defined in `supabase/migrations/`.

## Project layout

```
src/app/         Pages, API routes, sitemap and robots
src/sections/    Homepage sections
src/components/  Shared UI
src/services/    Server-only Supabase queries
src/lib/         Supabase clients, site constants, env validation
src/helper/      Small pure helpers
tests/           Node test runner tests
supabase/        Database migrations
docs/            Further documentation
```
