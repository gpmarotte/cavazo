# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Shop staff / owner-admin (primary buyer):** runs an independent beverage shop and needs one place to publish a catalog, keep stock and prices current, and process incoming orders.
- **Shoppers (`CUSTOMER`):** signed-in retail customers who browse the published catalog, build a cart, and submit a purchase order.
- **Public visitors:** browse published products and product detail without an account.
- **Cavazo operator:** the team running the multi-shop service. No platform-operator role, shop onboarding, or billing exists in the product yet.

## Product Purpose

Cavazo is a multi-shop SaaS for independent beverage retailers. Each shop gets a published, wine-led catalog plus a back office for categories, products, stock, pricing, and purchase orders. Success means a shop can run its catalog and receive customer orders without custom software, and shoppers can find the wine they want and request it. There is no online payment.

## Positioning

A wine-specialist experience: depth in wine data and presentation — producer, region, vintage, varietal, tasting notes — rather than a generic inventory tool. Other beverage categories are supported secondarily, not treated as equal to wine.

## Operating Context

- Shop staff maintain the catalog and stock manually; stock is not decremented automatically when an order is placed.
- A purchase order is a request. Staff move it through `PENDING` → `CONFIRMED` → `FULFILLED` (or `CANCELLED`); payment, pickup, and delivery are arranged offline.
- The interface ships in English (default) and Spanish, with locale-prefixed URLs. Product and category data are stored as entered and are not translated; seeded category names are Spanish.
- The current implementation formats all prices as USD in both locales, and runs on Vercel with a managed PostgreSQL database and Cloudflare R2 image hosting. The project plan targets $0/month on free tiers.

## Capabilities and Constraints

Implemented today:

- Public, published-only catalog with category-tree filtering and product detail.
- Credentials authentication with `ADMIN` / `CUSTOMER` roles, plus email-verified customer signup.
- Client-side cart, and purchase orders whose item names, prices, and totals are recomputed server-side from the database.
- Admin product CRUD, hierarchical category CRUD, direct-to-R2 image upload, and order status management.

Constraints and open decisions:

- **Single-shop today.** One shared catalog and one admin set exist. Multi-shop tenancy is a confirmed near-term requirement; tenant scoping, shop onboarding, and per-shop roles are not implemented.
- Wine-first, but other beverage categories (currently Espumantes and Gins) remain supported.
- No payment processing, no automatic stock decrement, no order-status notifications.
- Undecided: per-shop currency, locale, and branding; shop onboarding and commercial model; the platform-operator role; when stock should decrement.

## Brand Commitments

"Cavazo" is the working product name. No real brand identity, logo assets, or trademark claims have been established.

## Evidence on Hand

No real shop, customers, testimonials, press, production catalog, or brand assets exist. The seeded categories, products, prices, images, and homepage marketing copy are placeholder/demo data. Future work must not present them as a real business, real inventory, or social proof, and must not fabricate customers, benchmarks, or press.

## Product Principles

1. **Wine expertise leads.** Depth in wine is the reason to choose Cavazo; adjacent categories support the shop without diluting that focus.
2. **One connected workspace.** Catalog publication, stock, pricing, and orders stay consistent in one tool.
3. **Multi-shop is a design constraint now.** Even before tenancy ships, product decisions must not assume a single permanent shop.
4. **Orders are offline commitments.** Never imply payment, delivery, or guaranteed availability that the system does not actually handle.
5. **Label the placeholder.** Demo content stays visibly demo; never fabricate shop identity, social proof, or operational claims.
