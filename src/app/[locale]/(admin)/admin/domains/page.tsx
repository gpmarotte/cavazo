import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import {
  DomainForm,
  type DomainChallenge,
} from "@/components/admin/DomainForm";
import { getPlanLimits } from "@/lib/billing/plans";
import { getDomainProvider } from "@/lib/domains";
import { requireRole } from "@/lib/roles";
import { requireStore, ROOT_DOMAIN } from "@/lib/store";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/domains">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminDomains") };
}

function readChallenges(value: unknown): DomainChallenge[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") {
      return [];
    }
    const record = entry as Record<string, unknown>;
    if (
      typeof record.type !== "string" ||
      typeof record.domain !== "string" ||
      typeof record.value !== "string"
    ) {
      return [];
    }
    return [
      {
        type: record.type,
        domain: record.domain,
        value: record.value,
        ...(typeof record.reason === "string" ? { reason: record.reason } : {}),
      },
    ];
  });
}

export default async function AdminDomainsPage() {
  await requireRole("STORE_ADMIN");
  const store = await requireStore();
  const t = await getTranslations("Domain");

  const limits = getPlanLimits(store.plan);
  const provider = getDomainProvider();

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("title")}</Title>
        <Text c="dimmed">{t("subtitle")}</Text>
      </div>
      <DomainForm
        domain={store.domain}
        status={store.domainStatus}
        challenges={readChallenges(store.domainVerification)}
        defaultUrl={`${store.slug}.${ROOT_DOMAIN}`}
        canUseDomain={limits.customDomain}
        providerConfigured={provider.isConfigured()}
      />
    </Stack>
  );
}
