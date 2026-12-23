# Cavazo

![Cavazo storefront](docs/screenshots/cavazoui.png)

![Cavazo admin](docs/screenshots/cavazoadmin.png)

Cavazo is a multi-tenant inventory and storefront app for beverage shops. Each
shop gets its own branded public catalog, customer accounts, shopping cart and
order flow, plus an admin area for managing products, categories, suppliers,
purchase orders, users and store settings. A platform console lets operators
manage stores, trials, billing and custom domains.

## Features

- **Public storefront** — branded landing page, catalog and product details for
  published products only.
- **Customer accounts** — signup with email verification, cart, and personal
  order history.
- **Admin inventory** — products with category-specific attributes, categories,
  images (Cloudflare R2), stock tracking and order fulfillment.
- **Suppliers & purchases** — supplier directory and quantity-only purchase
  orders with PDF export; receiving a purchase order adds stock.
- **Multi-tenant SaaS** — per-store subdomains/custom domains, platform admin
  console, trial periods, Stripe billing and plan limits.
- **Localization** — English and Spanish UI (`next-intl`), with per-store text
  overrides and currency settings.

## Tech stack

- **Framework:** Next.js 16 (App Router, Turbopack, Cache Components)
- **UI:** Mantine v9, Tabler icons
- **Database:** PostgreSQL with Prisma 7
- **Auth:** custom JWT sessions (`jose`) + `bcryptjs`
- **Storage:** Cloudflare R2
- **Email:** Resend
- **Payments:** Stripe (mock provider in development)

## Getting Started

### 1. Install dependencies

```bash
npm install
```

`postinstall` runs `prisma generate`.

### 2. Configure environment

Copy `.env.example` to `.env.development` (or `.env`) and fill in the values.
For local development you can point `DATABASE_URL` and `DATABASE_URL_POOLED` at
a local PostgreSQL database (e.g. `postgresql://user:pass@localhost:5432/cavazodb`).
Generate `AUTH_SECRET` with `openssl rand -base64 32`.

### 3. Set up the database

```bash
npm run db:migrate
npm run db:seed
```

Seeding creates the default store, an admin user, a demo customer, categories
and sample products using the credentials in your env file.

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run db:generate` | Generate the Prisma client |
| `npm run db:migrate` | Apply database migrations |
| `npm run db:seed` | Seed the default store and demo data |
| `npm run db:studio` | Open Prisma Studio |
| `npx tsc --noEmit` | Type-check the project |

## Project structure

```
src/
├─ app/[locale]/          # locale-prefixed routes (/en/..., /es/...)
│  ├─ (site)/             # public storefront, cart, orders, auth
│  ├─ (admin)/admin/      # store admin area
│  └─ (platform)/platform/# platform operator console
├─ components/            # shared UI, cart, admin components
├─ i18n/                  # next-intl routing and messages
├─ lib/                   # data access, server actions, auth, billing
├─ proxy.ts               # route protection (Next.js 16 middleware)
└─ theme/                 # Mantine theme
messages/                 # en.json and es.json translations
prisma/                   # schema, migrations and seed script
docs/                     # screenshots and project docs
```
