# Cavazo — Implementation Notes & Decisions

Living record of milestone progress and the engineering decisions made during
implementation. The original project plan lives at
`~/.opencode/plan/cavazo-inventory-app-plan.md`; this file tracks the places
where the implementation intentionally diverges from that plan.

## Milestone status

- [x] **M1 — Scaffold** — Next.js + Mantine + TypeScript; theme toggle.
- [x] **M2 — Database** — Prisma schema (`User`, `Product`, `Category`,
      `PurchaseOrder`), migrations, admin seed script.
- [x] **M3 — Auth** — credentials login, role in session, route protection
      (done 2026-11-28).
- [x] **M4 — Storefront** — product catalog + detail pages (done 2026-11-28).
- [x] **M5 — Admin inventory** — product CRUD (table + forms) (done 2026-11-28).
- [x] **M6 — Images** — Cloudflare R2 upload (done 2026-11-29).
- [x] **M7 — Orders** — customer cart + purchase orders (done 2026-11-30).
- [ ] **M8 — Deploy** — Vercel + env vars.

## Decisions (deviations from the original plan)

### 1. Custom auth instead of Auth.js v5
The plan specified Auth.js v5. Implemented with **`jose` (JWT) + `bcryptjs` +
httpOnly cookie** instead, because:

- `next-auth` was not installed and its Next.js 16 compatibility is uncertain.
- The bundled Next.js 16 auth guide explicitly recommends `jose`/`iron-session`
  for stateless sessions.
- The project already tracks newer major versions than the plan listed.

The behavioral contract is unchanged: credentials login, bcrypt (12 rounds),
JWT session with `role` embedded, httpOnly cookie, and an `auth()`-style helper
for server components and route handlers.

Files: `src/lib/session.ts`, `src/lib/auth.ts`, `src/lib/roles.ts`,
`src/lib/actions.ts`.

### 2. `middleware.ts` → `proxy.ts`
Next.js 16 renamed the middleware convention to **`proxy`**. Route protection
lives in `src/proxy.ts` and exports a `proxy` function (Node.js runtime by
default).

### 3. Route layout (resolved plan collision)
The plan mapped both `(customer)/orders` and `(admin)/orders` to `/orders`.
Resolved as:

| Area | Routes |
|---|---|
| Public | `/`, `/login`, (future) `/catalog`, `/catalog/[id]` |
| Customer (`CUSTOMER`) | `/cart`, `/orders`, `/orders/[id]` |
| Admin (`ADMIN`) | `/admin`, `/admin/products`, `/admin/orders`, `/admin/users` |

The proxy enforces these prefixes.

### 4. Cache Components
`next.config.ts` enables `cacheComponents: true`, so any component that reads
the session must either sit behind a `<Suspense>` boundary (the header
`UserMenu` does) or opt out of static-shell validation with
`export const instant = false` (the admin page does).

### 5. Generic product catalog (not wine-only)
The app manages multiple product categories, so the `Wine` model was replaced
with a generic **`Product`** model plus a self-referencing **`Category`** tree:

- **Shared columns** on `Product`: `name`, `producer`, `region`, `alcohol`,
  `bottleSize`, `price`, `stock`, `imageUrl`, `description`, `tastingNotes`,
  `isPublished`, timestamps.
- **Category-specific data** (e.g. wine `vintage`/`varietal`) lives in a
  `Product.attributes` JSON column, so Gin/Espumante products don't carry
  unused wine columns.
- **`Category`** is a self-referencing tree (`parentId`) with a unique `slug`;
  one product belongs to exactly one category (`categoryId`, required).

Seeded examples: `Vinos` (sub-categories `Tinto`, `Blanco`, `Rosado`),
`Espumantes`, `Gins`.

### 6. Public storefront (M4)
- **Routes**: `/catalog` (list) and `/catalog/[id]` (detail). Category filtering
  via `?category=<slug>`, where a parent slug includes its descendants
  (`?category=vinos` shows Tinto + Blanco + Rosado products).
- **Data layer**: `src/lib/catalog.ts` (server-only) only ever returns
  `isPublished` products; `src/lib/format.ts` holds price/attribute formatting.
- **Rendering**: data is streamed behind `<Suspense>` (fresh per request) rather
  than `use cache`, since inventory changes often once admin CRUD lands.
- **Gotchas recorded**: seeded sample products must set `isPublished: true` or
  the storefront shows nothing; `notFound()` inside a streamed `<Suspense>`
  boundary returns HTTP 200 + `noindex` (documented Cache Components behavior).

### 7. Admin inventory CRUD (M5)
- **Routes**: `/admin` (dashboard with counts), `/admin/products` (table),
  `/admin/products/new`, `/admin/products/[id]`, `/admin/categories` (tree),
  `/admin/categories/new`, `/admin/categories/[id]`, `/admin/orders` (M7),
  `/admin/orders/[id]` (M7). Users remains a disabled placeholder. The `/admin`
  segment uses `export const instant = false` per page (session read at render).
- **Category master list**: supports create/edit/delete with hierarchical parent
  selection. Updates reject self/descendant parents to prevent cycles. Deleting
  a parent promotes its children to top level (`onDelete: SetNull`); categories
  with assigned products cannot be deleted until those products are reassigned.
- **Active/Inactive** is the existing `isPublished` column, relabeled "Active"
  in the admin UI — **no schema change**. Inactive (`isPublished: false`)
  products are hidden from the storefront but visible in `/admin/products`.
- **Per-category attributes**: `src/lib/attributes.ts` maps category slug →
  attribute fields (text/select), with sub-categories inheriting their nearest
  ancestor (e.g. `tinto` → `vinos` schema). Rendered in the form as a key/value
  list; values stored flat in `Product.attributes`. `src/lib/categories.ts`
  builds the indented category `<Select>` options.
- **Forms**: `@mantine/form` (`useForm`, uncontrolled mode, `validate`) — no
  `zod`. `@mantine/notifications` for delete feedback.
- **Mutations**: `src/lib/admin-actions.ts` (`"use server"`) — `createProduct`,
  `updateProduct`, `deleteProduct`, each re-verifying `getCurrentUser()` role
  against the DB (not just the Proxy's optimistic JWT check) and coercing input
  defensively. Empty attributes are stored as `Prisma.JsonNull`.
- **Gotcha**: Mantine `Table`'s compound sub-components (`Table.Thead`,
  `Table.Tbody`, `Table.ScrollContainer`, …) can't be used in a Server Component
  — the client-component reference loses its static properties and renders as
  `undefined` (HTTP 500). Use the standalone named exports instead
  (`TableThead`, `TableTbody`, `TableTr`, `TableTh`, `TableTd`,
  `TableScrollContainer`).

### 8. Image uploads (M6)
- **Flow**: admin uploads via Mantine `Dropzone` → a server action
  (`src/lib/upload-actions.ts`, `"use server"`) presigns a direct PUT to R2 →
  the browser uploads the bytes straight to R2 → the resulting **full public
  URL** is stored in `Product.imageUrl`. No server bandwidth is used.
- **R2 client**: `src/lib/r2.ts` — `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`
  pointed at `https://<account>.r2.cloudflarestorage.com` (region `auto`).
- **Decisions**: public reads use the `r2.dev` public URL (decision: full URL
  stored, not a key); orphaned objects are **not** cleaned up for v1; uploads
  limited to JPEG/PNG/WebP ≤ 5 MB (server-side type check, client-side size
  check). Constants in `src/lib/images.ts`.
- **Rendering**: storefront uses `<img>` (Mantine `Image`) with `loading="lazy"`
  on cards — no `next/image` optimizer, since R2 is zero-egress.
- **Env vars**: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
  `R2_BUCKET_NAME`, `R2_PUBLIC_URL`.
- **Note**: `@mantine/dropzone` has its own `styles.css` import (like
  `@mantine/notifications`) — added to the root layout.

### 9. Customer cart + purchase orders (M7)
- **Cart is client-side** (`src/components/cart/CartProvider.tsx`): a
  `localStorage`-backed external store read via `useSyncExternalStore`, wrapped
  around the app in the root layout. The server snapshot is always empty and the
  persisted cart loads on the client, so there is no hydration mismatch and no
  `setState`-in-effect lint violation. (The straightforward `useState` +
  `useEffect(localStorage)` pattern trips React's `react-hooks/set-state-in-effect`
  rule.)
- **Cart shape**: `{ productId, name, unitPrice, qty }` (name/price are display
  snapshots only). `AddToCartButton` (cards) and `AddToCartControl` (detail, with
  quantity + stock awareness) feed it; `CartButton` shows a live count badge in
  the header.
- **Checkout** (`src/lib/order-actions.ts`, `"use server"`): `createOrder` takes
  only `{ productId, qty }[]`, re-fetches **published** products and recomputes
  name/unit price/total from the DB (client amounts are ignored — tamper-proof).
  Total is computed in integer cents; the item snapshot is persisted as JSON so
  an order still reads correctly if a product later changes. Any authenticated
  user (CUSTOMER or ADMIN) can order.
- **Stock is not decremented automatically** in v1 — the admin manages `stock`
  manually. This defers the plan's "on creation vs. on confirmation" open
  question rather than guessing; a future milestone can decrement on `CONFIRMED`.
- **Customer routes** `/cart`, `/orders`, `/orders/[id]` (own orders, scoped by
  `userId`); **admin routes** `/admin/orders`, `/admin/orders/[id]` (all orders,
  `updateOrderStatus` for `PENDING`/`CONFIRMED`/`FULFILLED`/`CANCELLED`). Reads in
  `src/lib/orders.ts` normalize the `items` JSON defensively.
- **Auth**: customer pages `requireAuth()` and admin pages `requireRole("ADMIN")`,
  each with `export const instant = false` (session read at render); the Proxy
  already guards the `/cart`, `/orders`, `/admin/*` prefixes.
- **Seed**: added a demo customer (`customer@cavazo.app` /
  `customerGalo0014`, `CUSTOMER_EMAIL`/`CUSTOMER_PASSWORD`) so the customer flow
  is exercisable end-to-end.

## Actual stack vs. plan

| Layer | Plan | Actual |
|---|---|---|
| Framework | Next.js 14+ | Next.js 16.4.6 |
| UI | Mantine v7 | Mantine v9 |
| Auth | Auth.js v5 | `jose` + `bcryptjs` (custom) |
| ORM | Prisma | Prisma 7 |
| Database | Neon PostgreSQL | Neon PostgreSQL |

## Auth flow (as implemented)

1. Login form (`src/app/(auth)/login/login-form.tsx`) posts to the `login`
   server action via `useActionState`.
2. `login` looks up the user by email and compares the bcrypt hash.
3. On success it writes a signed JWT to the `cavazo_session` httpOnly cookie
   and redirects by role (admin → `/admin`, customer → `/`).
4. `src/proxy.ts` reads/verifies the cookie on protected routes (optimistic,
   no DB hit). Server components and API handlers must re-verify via
   `requireRole()` / `getCurrentUser()` close to the data.
5. `logout` deletes the cookie and redirects to `/login`.

## Environment variables

| Var | Purpose |
|---|---|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seed admin credentials |
| `CUSTOMER_EMAIL` / `CUSTOMER_PASSWORD` | Seed demo customer credentials |
| `AUTH_SECRET` | Signs the session JWT (`openssl rand -base64 32`) |
