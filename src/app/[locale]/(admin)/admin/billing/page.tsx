import {
  Alert,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { getBillingProvider } from "@/lib/billing";
import {
  daysUntil,
  getPlanLimits,
  isInGracePeriod,
} from "@/lib/billing/plans";
import { getStoreSubscription } from "@/lib/billing/subscriptions";
import { openPortal, startCheckout } from "@/lib/billing-actions";
import { requireRole } from "@/lib/roles";
import { requireStore } from "@/lib/store";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/billing">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminBilling") };
}

export default async function AdminBillingPage({
  searchParams,
}: PageProps<"/[locale]/admin/billing">) {
  await requireRole("STORE_ADMIN");
  const store = await requireStore();
  const subscription = await getStoreSubscription(store.id);
  const provider = getBillingProvider();
  const limits = getPlanLimits(store.plan);

  const locale = await getLocale();
  const t = await getTranslations("Billing");
  const tStatus = await getTranslations("Billing.subscriptionStatus");
  const tPlan = await getTranslations("Platform.plan");
  const tErrors = await getTranslations("Errors");
  const format = await getFormatter();

  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const checkout = typeof params.checkout === "string" ? params.checkout : null;
  const active =
    subscription?.status === "ACTIVE" || subscription?.status === "TRIALING";
  const trialDaysLeft =
    store.status === "TRIAL" ? daysUntil(store.trialEndsAt) : null;
  const graceActive = isInGracePeriod(store.status, store.graceEndsAt);

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("title")}</Title>
        <Text c="dimmed">{t("subtitle")}</Text>
      </div>

      {error ? (
        <Alert
          color="red"
          variant="light"
          icon={<IconAlertCircle size={16} />}
          title={t("errorTitle")}
        >
          {tErrors(error)}
        </Alert>
      ) : null}
      {checkout === "success" ? (
        <Alert color="green" title={t("successTitle")}>
          {t("checkoutSuccess")}
        </Alert>
      ) : null}
      {checkout === "cancelled" ? (
        <Alert color="yellow" title={t("cancelledTitle")}>
          {t("checkoutCancelled")}
        </Alert>
      ) : null}

      {trialDaysLeft !== null && store.trialEndsAt ? (
        <Alert color="blue" variant="light" title={t("trialEnds")}>
          {t("trialDaysLeft", { count: trialDaysLeft })}
          {" · "}
          {format.dateTime(store.trialEndsAt, { dateStyle: "medium" })}
        </Alert>
      ) : null}

      {graceActive && store.graceEndsAt ? (
        <Alert color="yellow" variant="light" title={t("graceTitle")}>
          {t("graceBody", {
            date: format.dateTime(store.graceEndsAt, { dateStyle: "medium" }),
          })}
        </Alert>
      ) : null}

      <Paper withBorder p="lg" radius="md">
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          <div>
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              {t("currentPlan")}
            </Text>
            <Title order={3}>{tPlan(store.plan)}</Title>
          </div>
          <div>
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              {t("status")}
            </Text>
            <Text>
              {subscription ? tStatus(subscription.status) : t("noSubscription")}
            </Text>
          </div>
          <div>
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              {t("periodEnd")}
            </Text>
            <Text>
              {subscription?.currentPeriodEnd
                ? format.dateTime(subscription.currentPeriodEnd, {
                    dateStyle: "medium",
                  })
                : t("none")}
            </Text>
          </div>
        </SimpleGrid>
      </Paper>

      {!provider.isConfigured() ? (
        <Alert color="yellow" title={t("notConfiguredTitle")}>
          {t("notConfigured")}
        </Alert>
      ) : null}

      <Paper withBorder p="lg" radius="md">
        <Stack gap="md">
          <Title order={2} size="h4">
            {t("actionsTitle")}
          </Title>
          <Text size="sm" c="dimmed">
            {t("actionsDescription")}
          </Text>
          <Group gap="sm" wrap="wrap">
            {!active ? (
              <form action={startCheckout}>
                <input type="hidden" name="plan" value="PRO" />
                <input type="hidden" name="locale" value={locale} />
                <Button type="submit" disabled={!provider.isConfigured()}>
                  {t("upgrade")}
                </Button>
              </form>
            ) : null}
            {subscription ? (
              <form action={openPortal}>
                <input type="hidden" name="locale" value={locale} />
                <Button
                  type="submit"
                  variant="default"
                  disabled={!provider.isConfigured()}
                >
                  {t("manage")}
                </Button>
              </form>
            ) : null}
          </Group>
        </Stack>
      </Paper>

      <Paper withBorder p="lg" radius="md">
        <Title order={2} size="h4" mb="xs">
          {t("limitsTitle")}
        </Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
          <Text size="sm">{t("limitProducts", { count: limits.maxProducts })}</Text>
          <Text size="sm">{t("limitSeats", { count: limits.maxSeats })}</Text>
          <Text size="sm">
            {t("limitCustomDomain", {
              value: limits.customDomain ? t("included") : t("notIncluded"),
            })}
          </Text>
          <Text size="sm">
            {t("limitBranding", {
              value: limits.removeBranding ? t("included") : t("notIncluded"),
            })}
          </Text>
        </SimpleGrid>
      </Paper>
    </Stack>
  );
}
