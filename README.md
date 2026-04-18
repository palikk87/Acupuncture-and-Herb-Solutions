# Acupuncture and Herb Solutions

Production-focused Next.js + Supabase platform for Traditional Chinese Medicine (TCM) care, AI-assisted herb recommendations, practitioner booking, and role-based operations.

## Core Stack

- **Frontend / API**: Next.js 16 (App Router, Route Handlers, Proxy)
- **Data + Auth + Storage**: Supabase (PostgreSQL + Auth + RLS + File buckets)
- **Scheduling**: Calendly API + webhook synchronization
- **CI/CD**: GitHub Actions workflow for lint/build checks
- **Roles**: `standard_user`, `admin`, `super_admin`

## Feature Coverage

- Unified Supabase authentication with role-aware navigation.
- Public AI consultant endpoint that is grounded in live Supabase data:
  - herb recommendations from `products`
  - practitioner referrals from `practitioners`
- Store catalog with category and TCM property filtering.
- Practitioner booking page with Calendly embeds.
- Calendly webhook ingestion into Supabase `appointments`.
- Admin dashboard for inventory and scheduling operations.
- Super admin tools:
  - permissions matrix
  - environment configuration editor (with optional GitHub secret sync)
- Database-level RLS policies for sensitive health and financial records.

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy env template and fill credentials:

```bash
cp .env.example .env.local
```

3. Apply Supabase schema:

```bash
# via Supabase SQL editor or CLI
# file: supabase/schema.sql
```

4. Run dev server:

```bash
npm run dev
```

## Environment Variables

See `.env.example` for all required keys, including:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CALENDLY_ACCESS_TOKEN`
- `CALENDLY_WEBHOOK_SIGNING_KEY`
- payment gateway keys/merchant settings
- optional GitHub App credentials for secret management

## Security Notes

- Route-level checks enforce role-based access for admin/super-admin APIs.
- Supabase RLS policies are the primary access-control boundary.
- Webhook signatures are verified for Calendly callbacks.
- GitHub secrets are encrypted client-side before API submission.
