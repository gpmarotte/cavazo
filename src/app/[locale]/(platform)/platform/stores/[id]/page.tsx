import { headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  Alert,
  Button,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconAlertTriangle, IconExternalLink } from "@tabler/icons-react";
import { getFormatter, getTranslations } from "next-intl/server";

import { CopyLinkButton } from "@/components/platform/CopyLinkButton";
import { StoreControls } from "@/components/platform/StoreControls";
import { StoreStatusLabel } from "@/components/platform/StoreStatusLabel";
import classes from "@/components/platform/platform.module.css";
import { Link } from "@/i18n/navigation";
import { getStoreDetail, type PlatformStoreDetail } from "@/lib/platform";
import { DEFAULT_STORE_SLUG, ROOT_DOMAIN } from "@/lib/store";

// Reads request-scoped session + store data.
export const instant = false;

/**
 * Public storefront URL for this tenant. Verified custom domains win; in
 * development the subdomain is reachable through `<slug>.localhost:<port>`.
 */
async function resolveStorefrontUrl(
  store: PlatformStoreDetail,
  locale: string
): Promise<string> {
  if (store.domain && store.domainStatus === "VERIFIED") {
    return `https://${store.domain}/${locale}`;
  }

  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "";
  const isLocal =
    host.includes("localhost") ||
    host.startsWith("127.") ||
    host.startsWith("[::1]");
  const port = host.includes(":") ? `:${host.split(":")[1]}` : "";

  return isLocal
    ? `http://${store.slug}.localhost${port}/${locale}`
    : `https://${store.slug}.${ROOT_DOMAIN}/${locale}`;
}

export async function generateMetadata(
  props: PageProps<"/[locale]/platform/stores/[id]">
) {
  const { id, locale } = await props.params;
  const store = await getStoreDetail(id);
  const t = await getTranslations({ locale, namespace: "Platform.store" });
  return { title: store ? t("metaTitle", { name: store.name }) : undefined };
}

export default async function PlatformStoreDetailPage(
  props: PageProps<"/[locale]/platform/stores/[id]">
) {
  const { id, locale } = await props.params;
  const store = await getStoreDetail(id);

  if (!store) {
    notFound();
  }

  const t = await getTranslations("Platform.store");
  const tPlatform = await getTranslations("Platform");
  const tBilling = await getTranslations("Billing.subscriptionStatus");
  const format = await getFormatter();
  const storefrontUrl = await resolveStorefrontUrl(store, locale);

  const blocked = store.status === "SUSPENDED" || store.status === "PAST_DUE";

  return (
    <Stack gap="lg">
      <nav aria-label={t("breadcrumbLabel")}>
        <Group gap={6} align="center" wrap="wrap">
          <Link href="/platform/stores" style={{ textDecoration: "none" }}>
            <Text component="span" size="sm" className={classes.muted}>
              {tPlatform("navStores")}
            </Text>
          </Link>
          <Text component="span" size="sm" className={classes.muted} aria-hidden>
            /
          </Text>
          <Text component="span" size="sm" fw={600} aria-current="page">
            {store.name}
          </Text>
        </Group>
      </nav>

      <Paper className={classes.card} radius="md" p="lg">
        <Group justify="space-between" align="flex-start" gap="md" wrap="wrap">
          <div style={{ minWidth: 0 }}>
            <Group gap="sm" align="center" wrap="wrap">
              <Title order={2} fz={{ base: 28, sm: 32 }} lh={1.15}>
                {store.name}
              </Title>
              <StoreStatusLabel
                status={store.status}
                label={tPlatform(`status.${store.status}`)}
              />
              <Text component="span" size="sm" className={classes.muted} aria-hidden>
                ·
              </Text>
              <Text component="span" size="sm" className={classes.muted}>
                {tPlatform(`plan.${store.plan}`)}
              </Text>
            </Group>
            <Group gap={6} mt={4} wrap="wrap">
              <Text size="sm" className={classes.muted}>
                {store.slug}
              </Text>
              {store.domain ? (
                <>
                  <Text size="sm" className={classes.muted} aria-hidden>
                    ·
                  </Text>
                  <Text size="sm" className={classes.muted}>
                    {store.domain}
                    {store.domainStatus !== "VERIFIED"
                      ? ` · ${tPlatform(`domainStatus.${store.domainStatus}`)}`
                      : ""}
                  </Text>
                </>
              ) : null}
              <CopyLinkButton
                value={storefrontUrl}
                copyLabel={t("copyStorefront")}
                copiedLabel={t("copied")}
                size="md"
              />
            </Group>
          </div>

          <Group gap="xs" wrap="wrap">
            <Button
              component="a"
              href={storefrontUrl}
              target="_blank"
              rel="noreferrer"
              variant="default"
              size="sm"
              radius="md"
              leftSection={<IconExternalLink size={16} />}
            >
              {t("storefrontCta")}
            </Button>
            <Button
              component="a"
              href={`/${locale}/platform/stores/${store.id}/billing`}
              variant="default"
              size="sm"
              radius="md"
            >
              {t("billingCta")}
            </Button>
          </Group>
        </Group>

        {blocked ? (
          <Alert
            color={store.status === "SUSPENDED" ? "red" : "yellow"}
            variant="light"
            icon={<IconAlertTriangle size={16} />}
            title={t(
              store.status === "SUSPENDED"
                ? "healthSuspendedTitle"
                : "healthPastDueTitle"
            )}
            mt="md"
          >
            <Stack gap={6}>
              <Text size="sm">
                {store.statusReason || t("healthBlockedBody")}
              </Text>
              {store.statusChangedAt ? (
                <Text size="xs" className={classes.muted}>
                  {t("statusChangedValue", {
                    date: format.dateTime(store.statusChangedAt, {
                      dateStyle: "medium",
                    }),
                    by: store.statusChangedBy ?? "—",
                  })}
                </Text>
              ) : null}
              <Button
                component="a"
                href={`/${locale}/platform/stores/${store.id}/billing`}
                variant="light"
                color={store.status === "SUSPENDED" ? "red" : "yellow"}
                size="compact-sm"
                w="fit-content"
              >
                {t("reviewBilling")}
              </Button>
            </Stack>
          </Alert>
        ) : null}

        <Divider my="md" />

        <div className={classes.ledger}>
          <Stat
            label={t("users")}
            value={store.userCount}
            href={`/platform/stores/${store.id}/users`}
            ariaLabel={t("viewUsers")}
          />
          <Stat label={t("categories")} value={store.categoryCount} />
          <Stat label={t("products")} value={store.productCount} />
          <Stat label={t("orders")} value={store.orderCount} />
        </div>

        <Divider my="md" />

        <Group gap="lg" wrap="wrap">
          <Meta
            label={t("subscriptionLabel")}
            value={
              store.subscriptionStatus
                ? tBilling(store.subscriptionStatus)
                : t("subscriptionNone")
            }
          />
          {store.currentPeriodEnd ? (
            <Meta
              label={t("renewsOn")}
              value={format.dateTime(store.currentPeriodEnd, {
                dateStyle: "medium",
              })}
            />
          ) : null}
          <Meta
            label={t("created")}
            value={format.dateTime(store.createdAt, { dateStyle: "medium" })}
          />
          {store.trialEndsAt ? (
            <Meta
              label={t("trialEnds")}
              value={format.dateTime(store.trialEndsAt, {
                dateStyle: "medium",
              })}
            />
          ) : null}
          {store.graceEndsAt ? (
            <Meta
              label={t("graceEnds")}
              value={format.dateTime(store.graceEndsAt, {
                dateStyle: "medium",
              })}
            />
          ) : null}
          {!blocked && store.statusChangedAt ? (
            <Meta
              label={t("statusChanged")}
              value={t("statusChangedValue", {
                date: format.dateTime(store.statusChangedAt, {
                  dateStyle: "medium",
                }),
                by: store.statusChangedBy ?? "—",
              })}
            />
          ) : null}
          <Meta
            label={t("lastUpdated")}
            value={format.dateTime(store.updatedAt, { dateStyle: "medium" })}
          />
        </Group>
      </Paper>

      <StoreControls
        store={{
          id: store.id,
          name: store.name,
          slug: store.slug,
          status: store.status,
          plan: store.plan,
          ownerName: store.owner?.name ?? null,
          ownerEmail: store.owner?.email ?? null,
          canDelete: store.slug !== DEFAULT_STORE_SLUG,
          counts: {
            users: store.userCount,
            categories: store.categoryCount,
            products: store.productCount,
            orders: store.orderCount,
          },
        }}
      />
    </Stack>
  );
}

function Stat({
  label,
  value,
  href,
  ariaLabel,
}: {
  label: string;
  value: number;
  href?: string;
  ariaLabel?: string;
}) {
  const content = (
    <>
      <Text className={classes.statValue}>{value}</Text>
      <Text className={classes.statLabel}>
        <span className={classes.muted}>{label}</span>
      </Text>
    </>
  );

  return (
    <div className={classes.ledgerCell}>
      {href ? (
        <Link href={href} className={classes.ledgerLink} aria-label={ariaLabel}>
          {content}
        </Link>
      ) : (
        content
      )}
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <Text size="xs" fw={600} className={classes.muted}>
        {label}
      </Text>
      <Text size="sm">{value}</Text>
    </div>
  );
}
