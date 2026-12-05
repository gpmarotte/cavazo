M15 (custom domains, PRO) is implemented, verified end-to-end, and documented.
What changed
Schema + migration (20261204050000_custom_domains)
- Store gains domainStatus (DomainStatus: NONE/PENDING/VERIFIED/ERROR), domainVerification (provider DNS challenges), domainAddedAt, trialEndsAt, graceEndsAt.
- Existing domain values are marked VERIFIED so old tenants keep resolving.
Domain provider abstraction (src/lib/domains/)
- DomainProvider contract: addDomain / verifyDomain / removeDomain.
- vercel.ts — Vercel REST adapter (add on v10, verify on v9, delete; team support).
- mock.ts — dev-only: connect returns PENDING + fake TXT, verify succeeds.
- DOMAIN_PROVIDER=vercel|mock selects; without Vercel credentials, dev uses mock and production reports "not configured".
- normalize.ts — lowercases, strips scheme/path/port, rejects IPs/localhost/single labels.
Store UI — /admin/domains (+ "Domain" nav item)
- Default address, connect form, plan gate (FREE shows a Pro upsell linking to billing), status badge.
- DNS challenge table, "Verify DNS", and "Remove domain" with a confirm modal.
- Server actions (src/lib/domain-actions.ts) re-verify STORE_ADMIN + store, reject platform hosts, enforce the PRO customDomain limit, handle uniqueness/provider errors, detach replaced domains, and clear the host cache.
Resolution
- A custom domain resolves only when domainStatus = VERIFIED, so a pending mapping can't hijack a host. getStoreBaseUrl() likewise uses the domain only once verified.
- The host→store cache now lives on globalThis, so clearStoreCache() from actions invalidates every server bundle.
Trial / grace polish
- New stores get a 14-day trial (TRIAL_DAYS); entering PAST_DUE starts a 7-day grace window (GRACE_DAYS) that isn't extended by retry webhooks and clears on activation.
- Shared isStoreActive/isStoreBlocked drive the proxy and order/admin guards: expired trials and expired grace park the store on /subscription; grace-active stores keep serving.
- /admin/billing shows "Trial ends · N days left" and a past-due grace notice; platform store detail shows the domain status.
Env: DOMAIN_PROVIDER, VERCEL_API_TOKEN, VERCEL_PROJECT_ID, VERCEL_TEAM_ID, TRIAL_DAYS, GRACE_DAYS, ROOT_DOMAIN added to .env.example.