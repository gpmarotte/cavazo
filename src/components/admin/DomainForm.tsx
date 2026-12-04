"use client";

import { useState, useTransition } from "react";
import {
  Alert,
  Badge,
  Button,
  Code,
  Group,
  Modal,
  Paper,
  Stack,
  Table,
  TableScrollContainer,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlertCircle, IconInfoCircle } from "@tabler/icons-react";
import type { DomainStatus } from "@/generated/prisma/enums";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import {
  connectCustomDomain,
  disconnectCustomDomain,
  verifyCustomDomain,
} from "@/lib/domain-actions";

import adminClasses from "./admin.module.css";

export type DomainChallenge = {
  type: string;
  domain: string;
  value: string;
  reason?: string;
};

const STATUS_COLORS: Record<DomainStatus, string> = {
  NONE: "gray",
  PENDING: "yellow",
  VERIFIED: "green",
  ERROR: "red",
};

export function DomainForm({
  domain,
  status,
  challenges,
  defaultUrl,
  canUseDomain,
  providerConfigured,
}: {
  domain: string | null;
  status: DomainStatus;
  challenges: DomainChallenge[];
  defaultUrl: string;
  canUseDomain: boolean;
  providerConfigured: boolean;
}) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Domain");
  const tErrors = useTranslations("Errors");
  const [value, setValue] = useState("");
  const [pending, startTransition] = useTransition();
  const [confirmRemove, setConfirmRemove] = useState(false);

  const reportFailure = (error: string) => {
    notifications.show({
      color: "red",
      title: t("failedTitle"),
      message: tErrors(error),
    });
  };

  const handleConnect = () => {
    startTransition(async () => {
      const result = await connectCustomDomain({ domain: value });
      if (!result.ok) {
        reportFailure(result.error);
        return;
      }
      setValue("");
      notifications.show({
        color: result.status === "VERIFIED" ? "green" : "blue",
        title:
          result.status === "VERIFIED"
            ? t("verifiedTitle")
            : t("connectedTitle"),
        message:
          result.status === "VERIFIED"
            ? t("verifiedMessage", { domain: value.trim() })
            : t("connectedMessage"),
      });
      router.refresh();
    });
  };

  const handleVerify = () => {
    startTransition(async () => {
      const result = await verifyCustomDomain();
      if (!result.ok) {
        reportFailure(result.error);
        return;
      }
      notifications.show({
        color: result.status === "VERIFIED" ? "green" : "blue",
        title:
          result.status === "VERIFIED"
            ? t("verifiedTitle")
            : t("stillPendingTitle"),
        message:
          result.status === "VERIFIED"
            ? t("verifiedMessage", { domain: domain ?? "" })
            : t("stillPendingMessage"),
      });
      router.refresh();
    });
  };

  const handleRemove = () => {
    startTransition(async () => {
      const result = await disconnectCustomDomain();
      setConfirmRemove(false);
      if (!result.ok) {
        reportFailure(result.error);
        return;
      }
      notifications.show({
        color: "green",
        title: t("removeTitle"),
        message: t("removeMessage"),
      });
      router.refresh();
    });
  };

  return (
    <Stack gap="lg">
      <Paper withBorder p="lg" radius="md">
        <Stack gap="md">
          <div>
            <Title order={2} size="h4">
              {t("currentTitle")}
            </Title>
            <Text size="sm" className={adminClasses.muted}>
              {t("currentDescription")}
            </Text>
          </div>

          <Group gap="sm" wrap="wrap">
            <Text size="sm" fw={500}>
              {t("defaultTitle")}
            </Text>
            <Code>{defaultUrl}</Code>
          </Group>

          {domain ? (
            <>
              <Group gap="sm" wrap="wrap">
                <Text size="sm" fw={500}>
                  {t("customDomain")}
                </Text>
                <Code>{domain}</Code>
                <Badge color={STATUS_COLORS[status]} variant="light" tt="none">
                  {t(`status.${status}`)}
                </Badge>
              </Group>

              {status === "PENDING" ? (
                <Alert
                  color="yellow"
                  variant="light"
                  icon={<IconInfoCircle size={16} />}
                  title={t("pendingTitle")}
                >
                  {t("pendingBody")}
                </Alert>
              ) : null}

              {challenges.length > 0 && status !== "VERIFIED" ? (
                <div>
                  <Text fw={500} size="sm" mb={4}>
                    {t("dnsTitle")}
                  </Text>
                  <Text size="sm" className={adminClasses.muted} mb="xs">
                    {t("dnsHelp")}
                  </Text>
                  <TableScrollContainer minWidth={520}>
                    <Table striped withTableBorder>
                      <TableThead>
                        <TableTr>
                          <TableTh>{t("dnsType")}</TableTh>
                          <TableTh>{t("dnsName")}</TableTh>
                          <TableTh>{t("dnsValue")}</TableTh>
                        </TableTr>
                      </TableThead>
                      <TableTbody>
                        {challenges.map((challenge, index) => (
                          <TableTr key={`${challenge.domain}-${index}`}>
                            <TableTd>{challenge.type}</TableTd>
                            <TableTd>
                              <Code>{challenge.domain}</Code>
                            </TableTd>
                            <TableTd>
                              <Code>{challenge.value}</Code>
                            </TableTd>
                          </TableTr>
                        ))}
                      </TableTbody>
                    </Table>
                  </TableScrollContainer>
                </div>
              ) : null}

              <Group gap="sm">
                <Button
                  onClick={handleVerify}
                  loading={pending}
                  disabled={!providerConfigured}
                >
                  {t("verify")}
                </Button>
                <Button
                  variant="subtle"
                  color="red"
                  onClick={() => setConfirmRemove(true)}
                  disabled={pending}
                >
                  {t("remove")}
                </Button>
              </Group>
            </>
          ) : (
            <>
              <div>
                <Title order={2} size="h4">
                  {t("connectTitle")}
                </Title>
                <Text size="sm" className={adminClasses.muted}>
                  {t("connectHelp")}
                </Text>
              </div>

              {!canUseDomain ? (
                <Alert
                  color="wine"
                  variant="light"
                  icon={<IconInfoCircle size={16} />}
                  title={t("proTitle")}
                >
                  <Stack gap="xs" align="flex-start">
                    <Text size="sm">{t("proBody")}</Text>
                    <Button
                      component="a"
                      href={`/${locale}/admin/billing`}
                      variant="light"
                      size="xs"
                    >
                      {t("upgrade")}
                    </Button>
                  </Stack>
                </Alert>
              ) : null}

              {!providerConfigured ? (
                <Alert
                  color="yellow"
                  variant="light"
                  icon={<IconAlertCircle size={16} />}
                >
                  {t("notConfigured")}
                </Alert>
              ) : null}

              <Group align="flex-end" gap="sm" wrap="wrap">
                <TextInput
                  label={t("domainLabel")}
                  placeholder={t("domainPlaceholder")}
                  value={value}
                  onChange={(event) => setValue(event.currentTarget.value)}
                  disabled={!canUseDomain || !providerConfigured}
                  w={{ base: "100%", xs: 320 }}
                />
                <Button
                  onClick={handleConnect}
                  loading={pending}
                  disabled={
                    !canUseDomain || !providerConfigured || value.trim() === ""
                  }
                >
                  {t("connect")}
                </Button>
              </Group>
            </>
          )}
        </Stack>
      </Paper>

      <Modal
        opened={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        title={t("removeConfirmTitle")}
        centered
      >
        <Stack gap="md">
          <Text size="sm">
            {t("removeConfirm", { domain: domain ?? "" })}
          </Text>
          <Group justify="flex-end">
            <Button
              variant="default"
              onClick={() => setConfirmRemove(false)}
              disabled={pending}
            >
              {t("cancel")}
            </Button>
            <Button color="red" onClick={handleRemove} loading={pending}>
              {t("remove")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
