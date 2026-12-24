# InfluSetu

AI-powered influencer intelligence, marketing automation & brand collaboration SaaS platform (India-first).

This repo is the Phase 1 (Foundation) scaffold generated from the project's Research & Strategy / PRD & Technical
Architecture / Implementation Guide docs. See `/docs` for living project documentation.

## Structure

```
/apps
  /web   Next.js 14 (App Router) + TypeScript + Tailwind CSS — frontend, role-based dashboards
  /api   NestJS — backend API, auth, RBAC, tenant isolation
/packages
  /db      Prisma schema + client (the ER diagram from the PRD tab)
  /ui      Shared component library (Tailwind-based)
  /config  Shared ESLint/TypeScript config
/docs
  DEVELOPMENT_PROGRESS.md
  CHANGELOG.md
  API_INTEGRATIONS.md
```

## Getting started

1. Copy `.env.example` to `.env` at the repo root and in `apps/api`, fill in real values.
2. Install dependencies:
   ```
   pnpm install
   ```
3. Generate the Prisma client and run the first migration (needs `DATABASE_URL` pointing at a real Postgres instance):
   ```
   pnpm db:generate
   pnpm db:migrate
   ```
4. Run everything in dev mode:
   ```
   pnpm dev
   ```
   - Web: http://localhost:3000
   - API: http://localhost:3001

## Phase 1 exit gate

A developer can clone this repo, run the steps above, sign in as each of the four roles (Super Admin, Agency,
Brand, Influencer), and see an empty but role-correct dashboard shell. See `/docs/DEVELOPMENT_PROGRESS.md` for
the current task-by-task status against the Implementation Guide.
