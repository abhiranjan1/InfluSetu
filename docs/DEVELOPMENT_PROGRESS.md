# Development Progress

Tracks the Implementation Guide's Phase 1 / Phase 2 / Phase 2+ task list. Update this file in every PR that
touches a tracked task.

## Phase 1: Foundation

| # | Task | Status | Notes |
| --- | --- | --- | --- |
| 1.1 | Scaffold monorepo (pnpm + Turborepo), CI pipeline | Done | Initial scaffold committed |
| 1.2 | Prisma schema from the ER diagram | Done | `packages/db/prisma/schema.prisma` — now also includes PaymentOrder, CreditTransaction, MarketplaceListing/Application, CompetitorHandle |
| 1.3 | Auth: email/password + Google OAuth, JWT access + refresh | Done | Registration takes an `accountType` (`AGENCY` \| `BRAND` \| `INFLUENCER`); Agency/Brand each get their own tenant (Agency row + starter Subscription, 20 free credits); Influencer gets no tenant (not a billing entity). A gated `POST /auth/bootstrap-super-admin` (shared-secret + "only if no Super Admin exists yet") provisions the first platform-admin account. |
| 1.4 | RBAC middleware | Done | `apps/api/src/common/guards/roles.guard.ts` + `@Roles()` — now actually enforced on the Admin module |
| 1.5 | Tenant isolation query helpers | Done | `apps/api/src/common/tenant/tenant-scoped.helper.ts` — 5/5 tests passing |
| 1.6 | Design system setup (Tailwind + shared UI package) | Scaffolded | `packages/ui`, Tailwind config in `apps/web` |
| 1.7 | `.env.example`, progress/changelog/integrations docs | Done | This file and its siblings in `/docs` |

## Phase 2: Core dashboards + Discovery + Campaigns + Billing + AI

| # | Task | Status | Notes |
| --- | --- | --- | --- |
| 2.1 | Super Admin dashboard | Done | `apps/api/src/admin` (live aggregate stats: tenants, users by role, campaigns by status, subscriptions by plan, marketplace/brand-monitoring counts) + `apps/web/src/app/admin` — real data, not a shell |
| 2.2 | Agency dashboard | Done | `apps/web/src/app/agency` — links to every live feature below |
| 2.3 | Brand and Influencer dashboards | Done | Brand (`apps/web/src/app/brand`): own campaigns + credit/plan summary, same tenant data model as Agency. Influencer (`apps/web/src/app/influencer`): their own Marketplace application history (pending/accepted/rejected) |
| 2.4 | CreatorDataProvider interface + mock/Instagram/YouTube/TikTok adapters | Done | `packages/creator-data` — 9/9 tests passing. TikTok adapter is real but intentionally limited: see "TikTok discovery" below |
| 2.5 | Authenticity / fake-follower scoring engine | Done | `packages/creator-data/src/authenticity.ts` — 5/5 tests passing |
| 2.6 | Discovery search API + UI | Done | `apps/api/src/discovery` + `apps/web/src/app/discovery` — end-to-end on mock data |
| 2.7 | Creator profile + authenticity score API + UI | Done | `apps/api/src/creators` + `apps/web/src/app/creators/[platform]/[handle]` |
| 2.8 | Free, no-login calculators (API + UI) | Done | `/calculators` page + API — engagement rate, fake-follower check, and paid-vs-organic, all fully working end to end |
| 2.9 | Campaign Management (full status workflow) API + UI | Done | `apps/api/src/campaigns` (6/6 workflow tests) + `apps/web/src/app/campaigns` (list, create, detail with status/creator-assignment controls, white-label report generation) |
| 2.10 | Billing: Razorpay order creation + webhook + credit ledger, API + usage UI | Done, **payment capture needs real Razorpay keys** | `apps/api/src/billing` (6/6 signature tests) + `apps/web/src/app/billing` — balance/ledger view works now; the "create order" button will error until real `RAZORPAY_KEY_ID`/`SECRET` are set, by design |
| 2.11 | AI Provider + shortlist-suggestion agent, API + UI | Done on mock provider, **real Anthropic/OpenAI mode needs a key** | `apps/api/src/ai` (5/5 tests) + `apps/web/src/app/ai-agent` — fully usable today since the mock reasoning engine needs no external key |
| 2.12 | Auth UI (login/register) + client workspaces API | Done | `apps/web/src/app/login`, `/register`, `apps/api/src/workspaces` — unlocks every JWT-protected page above |

## Phase 2+: Marketplace, monitoring, analytics, plan tiers, i18n

| # | Task | Status | Notes |
| --- | --- | --- | --- |
| 2.13 | Marketplace (two-sided creator/brand matching) | Done | `apps/api/src/marketplace` + `apps/web/src/app/marketplace` (public browse/apply, no account needed) and `/marketplace/manage` (agency-side: post briefs, review/accept/reject applications). Signed-in Influencer accounts get an authenticated apply route so applications show up in their own dashboard history |
| 2.14 | Brand Monitoring / competitive comparison | Done | `apps/api/src/brand-monitoring` + `apps/web/src/app/brand-monitoring` — tracks competitor handles, runs a live side-by-side comparison through the same `CreatorDataProvider` Discovery uses (no separate scraping pipeline) |
| 2.15 | Sentiment Analysis | Done | `apps/api/src/sentiment` (8/8 tests) + `apps/web/src/app/sentiment` — deterministic lexicon-based scoring (English + Hinglish), with negation-flipping and intensifier-weighting, fully explainable (every match is traceable to a word) |
| 2.16 | Paid-vs-organic performance analysis | Done | `apps/api/src/calculators` (`paidVsOrganic`, 3/3 tests) + added to `/calculators` page — pure arithmetic, no ad-platform OAuth required |
| 2.17 | Agency Professional/Enterprise tier gating + white-label reporting | Done | `@RequirePlan()` decorator + `PlanGuard` (`apps/api/src/common`, 3/3 tests) gate `apps/api/src/reports` (server-rendered HTML report branded with the agency's own name, never "InfluSetu"); wired into the campaign detail page as "Generate report" / "Download .html" |
| 2.18 | TikTok discovery | Done, **honestly limited by TikTok's own platform policy** | `packages/creator-data/src/providers/tiktok.ts` — TikTok's Display API has no `business_discovery`-equivalent endpoint (no arbitrary-handle lookup for anyone but TikTok's Research API, which is restricted to approved academic/safety researchers). So: `searchCreators` throws a clear "not possible" error (same as every mock/real provider — there is no TikTok discovery to deliver), and `getCreatorProfile` only works when the creator has personally connected their TikTok account via Login Kit and passes in their own OAuth token. This is a real constraint of TikTok's platform, not a missing feature |
| 2.19 | Full regional-language support (i18n) | Done, **two languages translated, architecture supports more** | `apps/web/src/lib/i18n` — English + Hindi fully translated (India's two largest language groups), with a language switcher wired into every dashboard, login and register. `satisfies Dictionary` means a partial translation fails the build rather than silently showing English. Adding Tamil/Telugu/Bengali/Marathi/Gujarati/Kannada/Malayalam/Punjabi/Odia is a copy of `dictionaries/en.ts` with every value translated — no professional translation vendor is wired up, so shipping those responsibly needs a fluent reviewer, which this pass can't fabricate |

**Legend:** Not started · Scaffolded (code exists, not wired to real data/tested) · Done (tested and, where it depends only on this repo's own logic, verified end-to-end).

**Known environment gap (not a code defect):** `prisma generate` cannot run inside the build sandbox used to produce this scaffold (its egress proxy blocks `binaries.prisma.sh`). This means `@influsetu/db`'s generated types don't exist yet in this checkout, so `apps/api` will show exactly 4 known TypeScript errors (`Role` not exported from `@influsetu/db`, `PrismaClient` not exported from `@prisma/client`) until you run:

```
pnpm --filter @influsetu/db run generate
```

on a machine/CI with normal internet access, against a real Postgres `DATABASE_URL`. Any build error *beyond* those 4 is a real bug, not this gap — that's how several genuine bugs were caught and fixed during this work (see CHANGELOG). All business logic that doesn't need a live database is unit-tested directly: **40 tests passing across 7 suites in `apps/api`, plus 9 in `packages/creator-data`.**

## Still not started / explicitly out of scope

- A creator-data "aggregator" provider mode (a paid data vendor) — open question in the Research & Strategy doc, needs a vendor chosen + a quote
- An actual translation vendor/pipeline for the remaining 9 target Indian languages (architecture is ready; translations themselves are not fabricated here — see 2.19)
- A full invite-based "agency adds a brand contact / client as a scoped Brand user" flow — Brand accounts today are self-serve, independent tenants (same model as Agency); an agency *inviting* a specific client into *their* workspace with restricted permissions is a different, larger feature not built in this pass
- Google OAuth sign**up** (as opposed to sign-**in**) always creates an Agency account — there's no way to pass `accountType` through the OAuth redirect today, so Brand/Influencer signup needs the email/password form

**Closed in the audit pass below:** Razorpay Checkout widget (now a real popup via `checkout.js`, wired to the existing order-creation API) and the Google OAuth frontend flow (the backend always issued tokens correctly; nothing in the browser caught them until now) are both done — see CHANGELOG.
