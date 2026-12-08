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
- [x] **M8 — Signup & email verification** — self-service customer accounts
      (done 2026-12-01).
- [ ] **M9 — Deploy** — Vercel + env vars.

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

**Gotcha (storefront)**: an async component that `await`s `searchParams` and
*then* runs uncached reads (Prisma) is reported by the 16.4 validator as
`blocking-prerender-dynamic` on the `searchParams` line, even though it lives
inside `<Suspense>`. Split the request read from the data reads
(`CatalogContent` → `CatalogData`) and give uncached siblings (the footer) their
own boundary. The `(site)` layout also exports `instant = false` because tenant
branding goes through `connection()` inside `getCurrentStore()`; `instant` does
not cascade for navigation validation, so the root layout's flag is not enough.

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
- **Stock is decremented on `FULFILLED`**, not on creation or confirmation. The
  admin status action checks every line inside a transaction and performs a
  conditional decrement (`stock >= qty`); if any product is short the whole
  transaction rolls back, the status stays unchanged, and the error names the
  product. The admin order detail also flags short lines with a warning icon.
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

### 10. Internationalization (English + Spanish)
- **Library**: `next-intl` v4 (App Router). Locales `en` (default) and `es`,
  config in `src/i18n/routing.ts`; request config `src/i18n/request.ts` reads the
  locale from `next/root-params`; locale-aware `Link`/`useRouter`/`usePathname`
  in `src/i18n/navigation.ts`.
- **URLs**: prefixed for every locale (`localePrefix: "always"`): `/en/catalog`,
  `/es/catalog`. All routes live under `src/app/[locale]/`; the root layout
  moved to `[locale]/layout.tsx` and sets `<html lang>`.
- **Proxy**: `src/proxy.ts` runs the next-intl middleware first (redirects
  unprefixed paths using the `NEXT_LOCALE` cookie or `Accept-Language`), then
  applies the existing auth checks to the locale-stripped path. Auth redirects
  keep the current locale.
- **Scope**: UI strings only. Product names, descriptions, and category names
  stay as stored (seeded categories are Spanish). Stored attribute values
  (e.g. espumante "Brut", "Charmat method") are data and not translated; attribute
  *labels* are.
- **Messages**: `messages/en.json` and `messages/es.json` share one key set,
  grouped by component/page namespace.
- **Server action errors**: actions return message *keys* (e.g. `nameRequired`),
  not English text. Client components translate them with `useTranslations("Errors")`.
  Field errors use the same keys.
- **Formatting**: prices use `Intl.NumberFormat(locale, { currency: "USD" })`
  via `formatPrice(price, locale)`; dates use next-intl formatters
  (`getFormatter` / `useFormatter`). The currency stays USD in both languages.
- **Server-side redirects** (`redirect("/login")` in `roles.ts`, `actions.ts`)
  stay unprefixed; the proxy localizes them on the follow-up request.
- **Links**: Mantine `Button component="a"` anchors build the prefix from the
  locale (`/${locale}/...`), since `Link` as a Mantine `component` breaks in
  Server Components (see §4 and §7).
- **Adding a language**: add the code to `routing.locales`, add
  `messages/<code>.json` with the same keys, and add the label in
  `src/components/LanguageSwitcher.tsx`.

### 11. Customer signup + email verification (M8)
- **Two-step flow.** `/signup` asks only for **name + email**. The email is the
  login username. Submitting creates a pending `EmailVerificationToken` and
  sends a link; the link lands on `/signup/verify?token=…`, which asks for a
  password and then creates the `User`, marks the email verified, signs the
  user in, and redirects to `/`. Passwords are therefore never collected before
  the address is proven.
- **No half-created users.** Pending name/email live on the token row, so
  `User.passwordHash` stays required (non-null) and no unusable account exists
  for addresses that never confirm. The migration backfills
  `User.emailVerifiedAt` for pre-existing (seeded) accounts so they are not
  locked out. *(Superseded by §19 for admin-created invites: the hash is now
  nullable for passwordless accounts.)*
- **Token safety.** 32 random bytes, `base64url` in the URL; only its SHA-256
  hash is stored. 24 h TTL, single use (deleted in the same transaction as the
  user insert), replaced on resend, and resends for the same address are
  throttled to one per minute. Expired rows are deleted on read.
- **No account enumeration.** `/signup` always reports "check your email" for a
  valid address. If the address already has an account, the owner receives an
  "you already have an account" email instead of a verification link. Login
  only reveals `emailNotVerified` after the password matches.
- **Sending email: Resend** (`src/lib/email.ts`). Vercel functions cannot send
  mail themselves, and Resend's HTTPS API avoids a persistent SMTP connection:
  one `fetch`, a 3,000/month free tier, and a Vercel Marketplace integration
  that injects the key. Postmark (better deliverability, paid) and Amazon SES
  (cheapest at volume, more setup) are the fallbacks; delivery is isolated
  behind `sendVerificationEmail()` so the provider can be swapped.
  - `RESEND_API_KEY`, `EMAIL_FROM` (verified domain), and `APP_URL` (used for
    links; falls back to `VERCEL_URL` / `VERCEL_PROJECT_PRODUCTION_URL` /
    `localhost:3000`).
  - Without `RESEND_API_KEY`, development logs the email + link to the server
    console; production returns an `emailSendFailed` error rather than silently
    skipping verification.
- **Routes/guards.** `/signup` and `/signup/verify` are public; the Proxy sends
  already-authenticated users away from `/signup` but leaves the verification
  landing page reachable. The verify page streams its DB lookup behind
  `<Suspense>` (Cache Components). Login now rejects unverified accounts.
- **i18n.** `Signup` namespace in both message files; the form posts its locale
  as a hidden field so the emailed subject/body and link match the UI language.
- **Files**: `src/lib/signup-actions.ts`, `src/lib/verification.ts`,
  `src/lib/email.ts`, `src/app/[locale]/(auth)/signup/**`, plus the
  `EmailVerificationToken` model and `User.emailVerifiedAt` in the schema.

### 12. Category attribute schemas in the database (M5 extension)

Category-specific product fields were originally hardcoded in
`src/lib/attributes.ts` (`SCHEMAS` keyed by top-level category slug). They now
live in the `CategoryAttribute` table and are edited from the admin category
form:

- **Model**: `CategoryAttribute` — `categoryId`, `name` (the JSON key stored in
  `Product.attributes`), `type` (`TEXT` | `SELECT`), `options` (`String[]`),
  `placeholder`, `position`. Unique per `(categoryId, name)`; deletes cascade.
- **Inheritance**: a category with no rows inherits the nearest ancestor's
  fields (`tinto`/`blanco`/`rosado` inherit `vinos`). The categories list shows
  "Inherited (n)" so a `0` does not read as "no attributes".
- **Editing**: `CategoryForm` includes a repeatable attribute editor (key, type,
  options, placeholder, reorder, remove). `createCategory` / `updateCategory`
  validate and sync rows in the same transaction as the category.
- **Product form**: the server loads all schemas (`getAdminAttributeSchemaMap`)
  and passes them to `ProductForm`, which resolves inherited fields by category
  id. No client-side database access.
- **Labels**: still `Attributes.<name>` in the message files, so seeded keys are
  translated. Admin-created keys fall back to a humanized name
  (`grape_variety` → "Grape variety") on both the product form and storefront.
- **Seed**: `seedCategoryAttributes()` upserts the vinos, espumantes, and gins
  schemas. Migration: `20261202000000_category_attributes`.

### 13. SaaS tenancy spine (M10)

First milestone of the SaaS conversion (`cavazo-saas-conversion-plan.md`). Adds
the tenant model and scopes every tenant-owned row, **with no user-visible
change**: a single default store is seeded and every request resolves to it.

- **Schema**: new `Store` model (`slug` unique, `domain` optional unique,
  `status` (`StoreStatus`), `plan` (`PlanTier`)).

  `storeId` was added to `User` (nullable — reserved for a future platform
  super-admin; store accounts always have it), `Category`,
  `CategoryAttribute`, `Product`, `PurchaseOrder`, and
  `EmailVerificationToken`.
- **Uniqueness is now per-store**: `User.email` → `@@unique([storeId, email])`,
  `Category.slug` → `@@unique([storeId, slug])`. Login/signup look users up by
  `(storeId, email)`.
- **Resolution seam**: `src/lib/store.ts` exposes `getCurrentStore()` /
  `requireStore()`. M10 returns the store with slug `DEFAULT_STORE_SLUG`
  (default `cavazo`); M11 will replace the function body with Host-based
  resolution (subdomain / custom domain) from `src/proxy.ts` — the data layer
  won't need to change.
- **Scoping**: every read in `catalog.ts`, `orders.ts`, `admin.ts`, `users.ts`
  and every mutation in `admin-actions.ts`, `order-actions.ts`,
  `category-actions.ts`, `user-actions.ts`, `actions.ts`, `signup-actions.ts`,
  `verification.ts` now filters/writes `storeId`. Admin mutations also verify
  the acting admin's `storeId` matches the request store, and product writes
  reject a category from another store.
- **Session**: `SessionPayload` and `AuthUser` carry `storeId: string | null`.
- **Migration**: `20261204000000_saas_tenancy_spine` creates the enums/`Store`,
  adds `storeId` as nullable, backfills a default store (`id = store_default`,
  slug `cavazo`), sets the tenant columns `NOT NULL`, then swaps the unique
  indexes. Idempotent for a populated DB (the generated diff alone would have
  failed on existing rows).
- **Seed**: creates the default store first and attaches admin, customer,
  categories, attributes, and products to it via compound-key upserts.
- **Deferred**: role expansion (`PLATFORM_ADMIN`), the `/platform` console,
  billing, branding, and custom domains remain in later milestones (M12–M15).

### 14. Host-based store resolution (M11)

Tenant resolution moved from the hardcoded default store to the request host.

- **Resolver**: `src/lib/tenancy.ts` maps a host to a store:
  1. exact custom-domain match (`Store.domain`),
  2. `<slug>.<ROOT_DOMAIN>` (default `cavazo.app`) subdomain,
  3. `<slug>.localhost` / `<slug>.lvh.me` for local development,
  4. loopback or the bare root domain → the default store.

  Results are cached in-memory for 60 s (`performance.now()` TTL, so it is not
  treated as unstable during prerender). `clearStoreCache()` is available for
  future store edits.
- **Server context**: `src/lib/store.ts` `getCurrentStore()` reads
  `x-forwarded-host` / `host` (plus `x-store-id` / `x-store-slug` overrides in
  development only) and calls `connection()` so store-dependent output is
  excluded from the static shell. `getStoreBaseUrl()` returns the store's
  custom domain, else the request host, for metadata and email links.
- **Proxy**: `src/proxy.ts` resolves the store from the host, redirects
  `SUSPENDED` / `PAST_DUE` stores to the localized `/subscription` page, and
  treats a session minted for another store as unauthenticated. The proxy
  imports the resolver directly (Node runtime); a resolution failure is logged
  and does not take down locale routing.
- **Pages**: new `/[locale]/subscription` page (`instant = false`) with
  `Subscription` messages in both locales. Root `generateMetadata` uses the
  store host as `metadataBase` and the store name as `siteName`.
- **Email**: `signup` builds the verification link with `getStoreBaseUrl()`
  instead of `APP_URL`.
- **Env**: optional `ROOT_DOMAIN` (default `cavazo.app`).
- **Still deferred**: DNS / Vercel custom-domain provisioning (M15); this
  milestone resolves hosts that already exist in DNS and in the `Store` table.

### 15. Platform admin + store onboarding (M12)

- **Roles**: the `Role` enum is now `PLATFORM_ADMIN | STORE_ADMIN | CUSTOMER`.
  A migration rewrites the enum (`ADMIN` → `STORE_ADMIN`) transactionally.
  Platform admins have `storeId = null`; store admins and customers always
  belong to a store.
- **Login**: on a platform host (root domain or localhost) `login` tries the
  operator account (`storeId: null`) first, then falls back to the store-scoped
  account; otherwise it only matches the current store. Redirects by role:
  platform → `/platform`, store admin → `/admin`, customer → `/`.
- **Guards**: new `requirePlatformAdmin()`. The Proxy now protects `/platform/*`
  (PLATFORM_ADMIN) in addition to `/admin/*` (STORE_ADMIN). The inactive-store
  subscription gate exempts `/platform` so an operator can manage a suspended
  store.
- **Console** at `/[locale]/(platform)/platform`:
  - dashboard KPIs (`getPlatformStats`),
  - store list with search / status filter (`getStoresList`),
  - store detail (`getStoreDetail`) with rename, plan, status, reset-owner-
    password, and delete controls,
  - create-store onboarding (store + subdomain + `STORE_ADMIN` owner in one
    transaction; status `TRIAL`), plus a plans settings page.

  Reads live in `src/lib/platform.ts` (intentionally spans tenants); mutations in
  `src/lib/platform-actions.ts`. Every action re-verifies PLATFORM_ADMIN and
  calls `clearStoreCache()` when the host mapping could change.
- **Seed**: adds `PLATFORM_ADMIN_EMAIL` / `PLATFORM_ADMIN_PASSWORD` (defaults
  `owner@cavazo.app` / `platformGalo0014`); the store admin is now `STORE_ADMIN`.
- **Navigation**: `PlatformNavLink` mirrors `AdminNavLink` — `PLATFORM_ADMIN`
  sessions get a "Platform" item (desktop nav + mobile drawer) linking to
  `/platform`; store admins still get "Admin" only.
- **Chrome**: the platform console renders its own `PlatformHeader` (app name +
  icon, "Platform" role chip, language/theme toggles, account menu with
  sign-out, and a "View site" link) inside the platform layout, so every
  operator page has a logout action.
- **Store detail**: the page is a tenant profile with an identity panel, a
  ledger of counts, and separate settings/owner/danger surfaces. It now shows
  subscription state and period end, a health alert for `PAST_DUE`/`SUSPENDED`
  with the recorded reason, actor and timestamp, and a `/users` roster linked
  from the Users count. New `Store` audit fields (`statusReason`,
  `statusChangedAt`, `statusChangedBy`) are written by `setStoreStatus`.
  Owner email changes go through an old → new typed confirmation; password and
  delete dialogs are real forms with explicit button types. Stores without an
  owner get an inline first-owner form (name, email, generated initial
  password) that creates a verified `STORE_ADMIN` and shows the password once.
- **Deferred**: impersonation ("log in as store admin") is not implemented —
  session cookies are host-scoped, so cross-domain impersonation needs a
  separate magic-link flow. Operators can reset the owner password instead.

### 16. Billing & subscriptions (M13)

- **Model**: `Subscription` (one per store) with provider-neutral fields
  (`provider`, provider customer/sub ids, `status`, `planTier`,
  `currentPeriodEnd`, `cancelAtPeriodEnd`) plus a `SubscriptionStatus` enum.
  `Store.plan`/`Store.status` remain the hot-path values, mirrored from the
  subscription.
- **Provider abstraction**: `src/lib/billing/` defines `BillingProvider`
  (`createCustomer`, `createCheckoutSession`, `createPortalSession`,
  `parseWebhookEvent`) and selects an implementation via `BILLING_PROVIDER`
  (`stripe` | `mock`). Stripe uses the HTTPS API directly (no SDK) and verifies
  webhook HMAC signatures. Development without `STRIPE_SECRET_KEY` uses the mock
  provider; `ALLOW_MOCK_BILLING=1` is required to use mock billing with a
  production build (testing only).
- **Plans / limits**: `PLAN_LIMITS` in `src/lib/billing/plans.ts` (FREE: 25
  products / 2 staff; PRO: 1000 / 10 + custom domain + branding removal). The
  product limit is enforced in `createProduct`, the staff-seat limit in the user
  role actions.
- **Flow**: the store owner (`/admin/billing`) and the operator
  (`/platform/stores/[id]/billing`) start checkout through a server action that
  creates/uses the provider customer and redirects to Checkout. "Manage
  billing" opens the provider's portal. `/api/billing/mock` simulates
  activation in development; `/api/billing/webhook` verifies and applies real
  provider events via `syncSubscription()` (upserts the subscription, mirrors
  `Store.status`/`Store.plan`, and clears the store-resolution cache).
- **Enforcement**: the Proxy already redirects `SUSPENDED`/`PAST_DUE` stores to
  `/subscription`; `isStoreActive()` additionally blocks product and order
  mutations from inactive stores.
- **Operator overview**: `/platform/billing` lists subscription statuses across
  stores (`getBillingOverview`).
- **Deferred**: proration/plan-change UX, invoices, dunning emails and a true
  grace period (PAST_DUE blocks immediately for now). Price IDs come from
  `STRIPE_PRICE_PRO`.

### 17. Per-store branding & customization (M14)

- **Model**: `StoreSettings` (one per store) with `brandName`, `logoUrl`,
  `faviconUrl`, `heroImageUrl`, `primaryColor`, `secondaryColor`, `fontFamily`
  and `textOverrides` (per-locale nested JSON).
- **Theme**: `getStoreTheme(settings)` generates a 10-shade Mantine palette from
  the store's `primaryColor` and replaces the `wine` palette, so the existing
  `color="wine"` / `var(--mantine-color-wine-*)` usages become branded. The root
  layout also emits `--brand-primary` / `--brand-secondary` CSS variables.
- **Dynamic shell**: `src/app/[locale]/layout.tsx` now exports
  `instant = false` because the theme, brand name and messages depend on the
  request store.
- **Text overrides**: the root layout loads the base catalogue with
  `getMessages()` and deep-merges `textOverrides[locale]` before passing them to
  `NextIntlClientProvider` (client components); the curated homepage copy and
  `Metadata` title/description are read directly in server components via
  `getTextOverride()`. Keeping the store lookup **out of
  `src/i18n/request.ts`** avoids an uncached DB query in the i18n path (which
  triggered Next's instant-navigation validation).
- **Brand surfaces**: the header, footer and admin header use `brandName` + logo;
  metadata uses the brand name, favicon and the store host as `metadataBase`;
  the home hero uses `heroImageUrl`.
- **Uploads**: `requestStoreAssetUpload(kind, contentType)` presigns
  `store-<id>/<logo|favicon|hero>/...` keys, guarded by STORE_ADMIN + store
  match.
- **Admin UI**: `/admin/settings` branding form (name, primary color,
  logo/favicon/hero uploads, curated EN/ES homepage copy) plus a Settings link
  in the admin nav. Store creation now seeds an empty `StoreSettings`.
- **Deferred**: arbitrary message-key editing (the UI exposes the homepage copy;
  the JSON accepts any key), font selection, a secondary-color UI and a live
  theme preview.

### 18. Custom domains (PRO) + trial/grace (M15)

- **Model**: `Store` gains `domainStatus` (`DomainStatus`), `domainVerification`
  (provider DNS challenges), `domainAddedAt`, `trialEndsAt` and `graceEndsAt`.
  A migration marks any pre-existing `domain` as `VERIFIED` so old tenants keep
  resolving.
- **Provider abstraction**: `src/lib/domains/` defines the `DomainProvider`
  contract (`addDomain` / `verifyDomain` / `removeDomain`) with a Vercel REST
  adapter (`VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`, optional `VERCEL_TEAM_ID`)
  and a development mock. `DOMAIN_PROVIDER=vercel|mock` selects; without Vercel
  credentials development uses the mock (connect → verify succeeds) and
  production reports “not configured”.
- **Resolution**: `src/lib/tenancy.ts` only matches a custom domain when
  `domainStatus = VERIFIED`, so a pending mapping cannot take over a host.
  `getStoreBaseUrl()` likewise prefers the custom domain only once verified.
- **Store UI**: new `/admin/domains` (+ nav item) with plan-gated connect form,
  status badge, DNS challenge table, verify and remove actions;
  `src/lib/domain-actions.ts` re-validates STORE_ADMIN + store, normalizes input,
  rejects platform hosts, enforces the PRO `customDomain` limit, handles
  provider/uniqueness errors, detaches replaced domains and calls
  `clearStoreCache()`.
- **Platform console**: store detail shows the domain status and trial/grace
  deadlines.
- **Trial/grace**: new stores get `trialEndsAt = now + TRIAL_DAYS` (14);
  `syncSubscription` sets `graceEndsAt = now + GRACE_DAYS` (7) when entering
  `PAST_DUE` (preserved across retries, cleared on activation). `isStoreActive`
  / `isStoreBlocked` (`src/lib/store-status.ts`) are shared by the proxy and
  server guards: expired trials and grace windows park the store on
  `/subscription`; billing shows a countdown/grace notice.
- **Cache**: the host→store cache lives on `globalThis` so `clearStoreCache()`
  (called from actions) invalidates every server bundle, not just the caller’s.
- **Deferred**: automatic trial expiry writes (the proxy treats an expired trial
  as blocked without flipping `status`), grace-period emails, and multi-domain
  per store.

### 19. Admin-created customer accounts (invite flow)

- **Passwordless rows**: `User.passwordHash` is now nullable. An admin creates a
  `CUSTOMER` account from `/admin/users/new` with no password and
  `emailVerifiedAt = null`, so the row exists (and can be listed/managed) but
  cannot sign in. Login treats a null hash exactly like a wrong password.
- **Invite token**: `EmailVerificationToken` gains an optional `userId`
  (`onDelete: Cascade`). Admin invites point at the existing passwordless row;
  tokens issued by self-signup leave it null and still create the user.
  `consumeVerificationToken` activates the linked row (sets the password and
  `emailVerifiedAt`) instead of inserting a duplicate. Deleting the account
  removes its pending invite.
- **Send/resend**: the user detail page shows “Send verification email” while the
  account is unverified and passwordless. `sendUserVerificationEmail` re-checks
  STORE_ADMIN + store, mints a single-use token, and reuses
  `sendVerificationEmail()` (24 h TTL). The invitee lands on
  `/signup/verify?token=…`, chooses a password, is signed in, and redirected
  home. If the same address later hits `/signup`, the passwordless account is
  treated as pending and gets the verification email rather than “you already
  have an account”.
- **Guards**: only `CUSTOMER` can be created this way; store admins are still
  created by promoting an existing account. The detail-page “Email verified”
  switch is disabled for passwordless accounts; the server rejects
  `emailVerified` on them so an unloginable “verified” account cannot exist.
  Editing the email invalidates any pending invite for the old address.
- **Deletion**: the existing “no order history” rule stays. The detail page adds
  a danger zone with the shared `DeleteUserButton`; it redirects back to the
  list after success.
- **Migration**: `20261208165448_admin_created_users` drops the NOT NULL on
  `User.passwordHash` and adds `EmailVerificationToken.userId`.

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
| `RESEND_API_KEY` | Resend API key for verification emails |
| `EMAIL_FROM` | Verified sender, e.g. `Cavazo <no-reply@cavazo.app>` |
| `APP_URL` | Absolute base URL for links in emails |
| `DEFAULT_STORE_SLUG` / `DEFAULT_STORE_NAME` | Store served until domain-based resolution lands (default `cavazo` / `Cavazo`) |
| `ROOT_DOMAIN` | Base domain for subdomain tenancy (default `cavazo.app`) |
| `PLATFORM_ADMIN_EMAIL` / `PLATFORM_ADMIN_PASSWORD` | Seed platform operator (no store) |
| `BILLING_PROVIDER` | `stripe` or `mock` (default: Stripe when configured, mock in dev) |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Stripe API + webhook signing secret |
| `STRIPE_PRICE_PRO` | Stripe price ID for the Pro plan |
| `ALLOW_MOCK_BILLING` | `1` enables the mock checkout route in a production build (testing only) |
