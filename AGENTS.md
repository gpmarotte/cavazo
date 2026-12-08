<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Cavazo — Agent Guide

Beverage inventory management app with three tiers: **Public** (browse),
**Customer** (`CUSTOMER`: cart + own orders), **Admin** (`ADMIN`: full control).
Storefront UI is in English; seeded category names are in Spanish.

> **Read `DECISIONS.md` first.** It is the living record of every intentional
> deviation from the plan (auth stack, proxy vs middleware, generic product
> model, per-milestone gotchas). The original plan is at
> `~/.opencode/plan/cavazo-inventory-app-plan.md` (§12 has the milestone
> checklist, §14 the deviation log). When a design choice is ambiguous, check
> both before guessing.

## Stack (actual, not plan)

| Layer | Choice |
|---|---|
| Framework | **Next.js 16.4.6** (App Router, Turbopack, Cache Components) |
| UI | **Mantine v9** (+ `@mantine/form`, `@mantine/notifications`, `@mantine/dropzone`) |
| Auth | **`jose` (JWT) + `bcryptjs`** + httpOnly cookie — *not* Auth.js v5 |
| ORM | **Prisma 7** (`@prisma/adapter-pg`; generated client in `src/generated/prisma`) |
| Database | PostgreSQL (local dev `localhost:5432/cavazodb`; prod: Prisma Postgres on Vercel) |
| Images | Cloudflare R2 (`@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`) |
| Package manager | npm (`package-lock.json`) |

The plan listed Next 14+/Mantine v7/Auth.js v5. Do **not** pattern-match on those;
use the versions above.

## Commands

```bash
npm run dev          # dev server (Turbopack)
npm run build        # production build
npm run lint         # eslint
npx tsc --noEmit     # typecheck
npx next typegen     # regenerate typed route helpers after adding/renaming routes

npm run db:generate  # prisma generate (also runs on postinstall)
npm run db:migrate   # prisma migrate deploy
npm run db:seed      # seed admin + demo customer + categories + products
npm run db:studio    # prisma studio
```

Vercel's build command (`vercel.json`) is `prisma migrate deploy && next build`
(automated migrations on deploy).

## Environment variables

Template in `.env.example`; real values in `.env` / `.env.development` (both
gitignored). Env is loaded via `@next/env`'s `loadEnvConfig` in
`prisma7.config.ts` and `prisma/seed.ts`.

| Var | Notes |
|---|---|
| `DATABASE_URL` | Direct connection — used by Prisma CLI / migrations |
| `DATABASE_URL_POOLED` | Runtime queries use this first, falling back to `DATABASE_URL` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seed admin (`admin@cavazo.app` / `adminGalo0014` in dev) |
| `CUSTOMER_EMAIL` / `CUSTOMER_PASSWORD` | Seed demo customer (`customer@cavazo.app` / `customerGalo0014` in dev) |
| `AUTH_SECRET` | Signs the session JWT (`openssl rand -base64 32`) |
| `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL` | Signup verification emails (Resend) |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` | Image uploads |

## Architecture

```
src/
├─ app/
│  ├─ globals.css
│  └─ [locale]/             # every route is locale-prefixed (/en/..., /es/...)
│     ├─ layout.tsx         # root: <html lang>, providers, global SiteHeader
│     ├─ page.tsx           # public home
│     ├─ catalog/           # public storefront (published-only)
│     ├─ cart/              # customer cart (client-side)
│     ├─ orders/            # customer own orders (+ [id])
│     ├─ (auth)/login/
│     └─ (admin)/admin/     # dashboard, products, categories, orders
├─ i18n/                    # next-intl: routing, request config, navigation
├─ components/
│  ├─ SiteHeader.tsx, MobileNav.tsx, UserMenu.tsx, ThemeToggle.tsx, CategoryNav.tsx, ProductCard.tsx
│  ├─ cart/                 # CartProvider, CartButton, AddToCart*, CartView
│  └─ admin/                # AdminNav, ProductForm, ImageUpload, OrderStatusControl, ...
├─ lib/
│  ├─ prisma.ts             # PrismaClient (DATABASE_URL_POOLED ?? DATABASE_URL)
│  ├─ session.ts, auth.ts, roles.ts, actions.ts   # auth stack
│  ├─ catalog.ts            # public reads (published-only)
│  ├─ admin.ts, admin-actions.ts                  # admin reads/mutations
│  ├─ orders.ts, order-actions.ts                 # order reads/mutations
│  ├─ attributes.ts, categories.ts                # per-category attributes
│  ├─ r2.ts, upload-actions.ts, images.ts         # image upload
│  └─ format.ts             # shared price/status/attribute formatting
├─ proxy.ts                 # route protection (Next 16's renamed middleware)
└─ theme/mantine.ts         # "wine" primary color
```

`src/lib/*-actions.ts` and `src/lib/actions.ts` are `"use server"` modules;
`src/lib/*.ts` data-access files are `server-only` (except `format.ts`, `images.ts`,
which are shared with client code).

## Data model (`prisma/schema.prisma`)

- **User** — `email` (unique per store), `passwordHash?` (null for
  admin-created accounts awaiting invite), `name?`, `role` (`STORE_ADMIN` |
  `CUSTOMER`), `emailVerifiedAt?`.
- **Category** — `name`, `slug` (unique), self-referencing `parentId` tree; one
  product belongs to exactly one category (`categoryId`, required, `Restrict`).
- **CategoryAttribute** — per-category attribute schema: `name` (the JSON key),
  `type` (`TEXT` | `SELECT`), `options` (String[]), `placeholder`, `position`.
  Subcategories inherit the nearest ancestor's fields. Edited from the admin
  category form; labels come from the `Attributes` message namespace.
- **Product** — `name`, `producer?`, `region?`, `alcohol?` (Decimal), `bottleSize?`,
  `price` (Decimal), `stock`, `imageUrl?`, `description?`, `tastingNotes?`,
  `attributes` (Json, category-specific data), `isPublished` (drives storefront visibility).
- **PurchaseOrder** — customer order: `userId`, `status`
  (`PENDING|CONFIRMED|FULFILLED|CANCELLED`), `items` (Json snapshot
  `[{productId,name,unitPrice,qty}]`), `total` (Decimal).
- **Supplier** — per-store vendor: `name` (unique per store), `contactName`,
  `email`, `phone`, `whatsappUrl`, `isActive`, `taxId`, `address`, `country`,
  `website`, `paymentTerms`, `notes`. Managed at `/admin/suppliers`.
- **SupplierOrder** — quantity-only purchase order placed with a supplier:
  `supplierId`, `status` (`DRAFT|ORDERED|RECEIVED|CANCELLED`), `reference`,
  `items` (Json snapshot `[{productId?,name,qty}]`), `orderedAt`, `expectedAt`,
  `receivedAt`, `notes`. Prices/costs are intentionally not tracked. Managed at
  `/admin/purchases`. Flow is DRAFT → ORDERED → RECEIVED (or CANCELLED from an
  open state). Receiving adds each linked product's quantity to `stock` inside a
  transaction; RECEIVED and CANCELLED are final, and only drafts can be edited
  or deleted. PDF export lives at `/api/purchases/[id]/pdf` (built with
  `@react-pdf/renderer`, quantity-only, no logo).

**No new migrations needed for orders** — the `PurchaseOrder` table exists since
the initial migration. After editing the schema, run `npm run db:migrate` +
`npm run db:generate`.

## Auth & route protection (three layers)

1. **`src/proxy.ts`** — optimistic, JWT-only (no DB) checks. Redirects:
   `/admin/*` → requires ADMIN; `/cart` & `/orders` → requires any auth;
   `/login` when already signed in → role home.
2. **Server guards** — `requireAuth()` / `requireRole("ADMIN")` in pages, and
   `getCurrentUser()` (DB-backed) in every `"use server"` action.
3. **Query scoping** — storefront reads only `isPublished`; order reads scoped by
   `userId` for customers.

## Conventions & gotchas (read before writing code)

- **Next.js 16 ≠ training data.** `middleware.ts` is now **`proxy.ts`**; Cache
  Components is on (`cacheComponents: true`, `partialPrefetching: true`). Any
  component that reads the session must be behind `<Suspense>` (like `UserMenu`)
  or opt out with `export const instant = false` (admin/customer pages that call
  `requireRole`/`requireAuth`).
- **Mantine `Table`** compound sub-components (`Table.Thead`, `Table.Tbody`, …)
  break in Server Components. Import the standalone names: `TableThead`,
  `TableTbody`, `TableTr`, `TableTh`, `TableTd`, `TableScrollContainer`.
- **`Link` as Mantine `component`** fails in Server Components. Use
  `component="a"` (with `href`) or wrap in `<Link>`.
- **ThemeToggle** must render both icons and hide one via `darkHidden` /
  `lightHidden` (keyed off `data-mantine-color-scheme`); conditionally rendering
  from `useComputedColorScheme` causes hydration mismatches.
- **`@mantine/notifications` and `@mantine/dropzone`** each need their own
  `styles.css` import in `src/app/layout.tsx`.
- **Cart is client-side** (`src/components/cart/CartProvider.tsx`) via
  `localStorage` + `useSyncExternalStore`. Never read `localStorage` during
  render; the server snapshot is always empty.
- **Prisma 7**: client is imported from `@/generated/prisma/client` (NOT
  `@prisma/client`); instantiate with `new PrismaClient({ adapter: new PrismaPg({ connectionString }) })`.
  Model accessors are camelCase (`prisma.purchaseOrder`). Enums/types from
  `@/generated/prisma/enums` and `@/generated/prisma/client`.
- **Decimals & Json**: `price`/`total`/`alcohol` are Decimal — convert with
  `.toString()` before display; `items`/`attributes` Json is normalized
  defensively on read (see `src/lib/orders.ts`, `src/lib/catalog.ts`).
- **Prices & currency**: `StoreSettings.currency` (ISO 4217, default `USD`) is
  editable in Admin → Settings. Read it with `getStoreCurrency()` and format via
  `formatPrice(price, locale, currency)` / `formatCents(cents, locale, currency)`.
  Do money math in integer cents (`priceToCents`), never float multiplication.
  Changing the currency relabels amounts; it does not convert stored values.
- **Typed route props**: pages use `PageProps<"/route">` / `LayoutProps<"/route">`.
  Run `npx next typegen` after adding/renaming routes or `tsc` will fail.
- **Storefront visibility**: only `isPublished: true` products appear on
  `/catalog`; admin pages show everything.
- **Stock is decremented when an order moves into `FULFILLED`** (inside a
  transaction, conditional on sufficient stock). If any line is short, the
  transition is rejected and the status is unchanged; the admin order detail
  flags short lines with a warning icon. Other status changes do not touch stock.
- **i18n (en + es)**: never hardcode UI text. Add keys to *both*
  `messages/en.json` and `messages/es.json` (same shape). Import `Link`,
  `useRouter`, `usePathname` from `@/i18n/navigation`, not `next/link` or
  `next/navigation`. Build hrefs for Mantine `component="a"` buttons as
  `/${locale}/...`. Server actions return error *keys* (see `Errors` namespace),
  which the client translates. Dates and prices go through `next-intl`
  formatters. See `DECISIONS.md` §10.
- **Icons** come from `@tabler/icons-react` (e.g. `IconShoppingCart`, `IconTrash`).
