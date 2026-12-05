"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  Alert,
  Button,
  CopyButton,
  Group,
  Modal,
  Paper,
  PasswordInput,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconAlertTriangle,
  IconCheck,
  IconCopy,
  IconLock,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import type { PlanTier, StoreStatus } from "@/generated/prisma/enums";
import { useRouter } from "@/i18n/navigation";
import {
  createStoreOwner,
  deleteStore,
  renameStore,
  resetOwnerPassword,
  setStorePlan,
  setStoreStatus,
  updateStoreOwner,
} from "@/lib/platform-actions";

import classes from "./platform.module.css";

const PLANS: PlanTier[] = ["FREE", "PRO"];
const STATUSES: StoreStatus[] = ["TRIAL", "ACTIVE", "PAST_DUE", "SUSPENDED"];
const PASSWORD_CHARS =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";

function generatePassword(): string {
  const bytes = new Uint32Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => PASSWORD_CHARS[byte % PASSWORD_CHARS.length])
    .join("");
}

export function StoreControls({
  store,
}: {
  store: {
    id: string;
    name: string;
    slug: string;
    status: StoreStatus;
    plan: PlanTier;
    ownerName: string | null;
    ownerEmail: string | null;
    canDelete: boolean;
    counts: {
      users: number;
      categories: number;
      products: number;
      orders: number;
    };
  };
}) {
  const router = useRouter();
  const t = useTranslations("Platform.store");
  const tPlatform = useTranslations("Platform");
  const tErrors = useTranslations("Errors");

  const [name, setName] = useState(store.name);
  const [plan, setPlan] = useState<PlanTier>(store.plan);
  const [status, setStatus] = useState<StoreStatus>(store.status);
  const [statusReason, setStatusReason] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [confirmOpen, confirmModal] = useDisclosure(false);
  const [deleteOpen, deleteModal] = useDisclosure(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  const [passwordOpen, passwordModal] = useDisclosure(false);
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordConfirmError, setPasswordConfirmError] = useState(false);
  const [passwordDone, setPasswordDone] = useState(false);
  const [passwordPending, setPasswordPending] = useState(false);

  const [ownerName, setOwnerName] = useState(store.ownerName ?? "");
  const [ownerEmail, setOwnerEmail] = useState(store.ownerEmail ?? "");
  const [ownerSaving, setOwnerSaving] = useState(false);
  const [ownerFieldErrors, setOwnerFieldErrors] = useState<{
    name?: string;
    email?: string;
  }>({});
  const [ownerConfirmOpen, ownerConfirmModal] = useDisclosure(false);
  const [ownerConfirmValue, setOwnerConfirmValue] = useState("");
  const [ownerConfirmError, setOwnerConfirmError] = useState(false);

  const [newOwnerPassword, setNewOwnerPassword] = useState("");
  const [newOwnerPending, setNewOwnerPending] = useState(false);
  const [newOwnerErrors, setNewOwnerErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});
  const [createdOwner, setCreatedOwner] = useState<{
    email: string;
    password: string;
  } | null>(null);

  const dirtyName = name.trim() !== store.name;
  const dirtyPlan = plan !== store.plan;
  const dirtyStatus = status !== store.status;
  const dirty = dirtyName || dirtyPlan || dirtyStatus;
  const ownerNameDirty = ownerName.trim() !== (store.ownerName ?? "");
  const ownerEmailDirty =
    ownerEmail.trim().toLowerCase() !== (store.ownerEmail ?? "");
  const ownerDirty = ownerNameDirty || ownerEmailDirty;

  const suspendsStore = dirtyStatus && status === "SUSPENDED";
  const downgradesPlan = dirtyPlan && store.plan === "PRO" && plan === "FREE";
  const needsConfirmation = suspendsStore || downgradesPlan;
  const changeCount =
    Number(dirtyName) + Number(dirtyPlan) + Number(dirtyStatus);

  useEffect(() => {
    if (!dirty && !ownerDirty) {
      return;
    }
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty, ownerDirty]);

  const ownerLabel = store.ownerName
    ? `${store.ownerName} · ${store.ownerEmail}`
    : (store.ownerEmail ?? t("noOwner"));

  const reportError = (error: string) => {
    notifications.show({
      color: "red",
      title: t("failedTitle"),
      message: tErrors(error),
    });
  };

  const applyChanges = async () => {
    setSaving(true);
    setNameError(null);
    let firstError: string | null = null;
    let changed = false;

    if (dirtyName) {
      const result = await renameStore(store.id, name);
      if (result.ok) {
        changed = true;
      } else {
        firstError ??= result.error;
        if (result.fieldErrors?.name) {
          setNameError(result.fieldErrors.name);
        }
      }
    }

    if (dirtyPlan) {
      const result = await setStorePlan(store.id, plan);
      if (result.ok) {
        changed = true;
      } else {
        firstError ??= result.error;
      }
    }

    if (dirtyStatus) {
      const result = await setStoreStatus(store.id, status, statusReason);
      if (result.ok) {
        changed = true;
      } else {
        firstError ??= result.error;
      }
    }

    setSaving(false);

    if (firstError) {
      reportError(firstError);
    } else if (changed) {
      notifications.show({
        color: "green",
        title: t("settingsSavedTitle"),
        message: t("settingsSavedMessage"),
      });
    }

    if (changed) {
      router.refresh();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!dirty || saving || !name.trim()) {
      return;
    }
    if (needsConfirmation) {
      confirmModal.open();
      return;
    }
    void applyChanges();
  };

  const applyOwnerChanges = async () => {
    setOwnerFieldErrors({});
    setOwnerSaving(true);
    const result = await updateStoreOwner(store.id, ownerName, ownerEmail);
    setOwnerSaving(false);

    if (!result.ok) {
      if (result.fieldErrors) {
        setOwnerFieldErrors(result.fieldErrors);
      } else {
        reportError(result.error);
      }
      return;
    }

    ownerConfirmModal.close();
    notifications.show({
      color: "green",
      title: t("ownerUpdatedTitle"),
      message: t("ownerUpdatedMessage"),
    });
    router.refresh();
  };

  const handleOwnerSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!store.ownerEmail || ownerSaving) {
      return;
    }

    // Changing the login address is the riskiest owner edit; review it first.
    if (ownerEmailDirty) {
      setOwnerConfirmValue("");
      setOwnerConfirmError(false);
      ownerConfirmModal.open();
      return;
    }

    void applyOwnerChanges();
  };

  const handleOwnerConfirm = () => {
    const expected = ownerEmail.trim().toLowerCase();
    if (ownerConfirmValue.trim().toLowerCase() !== expected) {
      setOwnerConfirmError(true);
      return;
    }
    setOwnerConfirmError(false);
    void applyOwnerChanges();
  };

  const handleCreateOwner = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newOwnerPending) {
      return;
    }

    setNewOwnerErrors({});
    setNewOwnerPending(true);
    const result = await createStoreOwner(
      store.id,
      ownerName,
      ownerEmail,
      newOwnerPassword
    );
    setNewOwnerPending(false);

    if (!result.ok) {
      if (result.fieldErrors) {
        setNewOwnerErrors(result.fieldErrors);
      } else {
        reportError(result.error);
      }
      return;
    }

    setCreatedOwner({
      email: ownerEmail.trim().toLowerCase(),
      password: newOwnerPassword,
    });
    setNewOwnerPassword("");
    notifications.show({
      color: "green",
      title: t("ownerCreatedTitle"),
      message: t("ownerCreatedToast"),
    });
    router.refresh();
  };

  const openPasswordModal = () => {
    setPassword("");
    setPasswordConfirm("");
    setPasswordError(null);
    setPasswordConfirmError(false);
    setPasswordDone(false);
    passwordModal.open();
  };

  const closePasswordModal = () => {
    if (passwordPending) {
      return;
    }
    passwordModal.close();
    setPassword("");
    setPasswordConfirm("");
    setPasswordError(null);
    setPasswordConfirmError(false);
    setPasswordDone(false);
  };

  const handlePasswordSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!store.ownerEmail) {
      return;
    }
    setPasswordError(null);

    if (passwordConfirm.trim().toLowerCase() !== store.slug) {
      setPasswordConfirmError(true);
      return;
    }
    setPasswordConfirmError(false);

    setPasswordPending(true);
    const result = await resetOwnerPassword(store.id, password);
    setPasswordPending(false);

    if (!result.ok) {
      if (result.fieldErrors?.password) {
        setPasswordError(result.fieldErrors.password);
      } else {
        reportError(result.error);
      }
      return;
    }

    setPasswordDone(true);
    notifications.show({
      color: "green",
      title: t("savedTitle"),
      message: t("passwordResetMessageFor", { email: store.ownerEmail }),
    });
    router.refresh();
  };

  const handleDelete = async () => {
    setDeleteError(null);
    setDeletePending(true);
    const result = await deleteStore(store.id, deleteConfirm);
    setDeletePending(false);

    if (!result.ok) {
      setDeleteError(result.error);
      return;
    }

    notifications.show({
      color: "green",
      title: t("savedTitle"),
      message: t("deletedMessage", { name: store.name }),
    });
    router.push("/platform/stores");
    router.refresh();
  };

  return (
    <Stack gap="lg">
      <Paper className={classes.card} radius="md" p="lg">
        <form onSubmit={handleSubmit} className={classes.form}>
          <Stack gap="lg">
            <div>
              <Title order={2} size="h4">
                {t("settingsTitle")}
              </Title>
              <Text size="sm" className={classes.muted}>
                {t("settingsDescription")}
              </Text>
            </div>

            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
              <TextInput
                label={t("renameLabel")}
                value={name}
                onChange={(event) => {
                  setName(event.currentTarget.value);
                  setNameError(null);
                }}
                error={
                  !name.trim()
                    ? tErrors("storeNameRequired")
                    : nameError
                      ? tErrors(nameError)
                      : undefined
                }
                autoComplete="off"
              />
              <Select
                label={t("plan")}
                data={PLANS.map((value) => ({
                  value,
                  label: tPlatform(`plan.${value}`),
                }))}
                value={plan}
                onChange={(value) => setPlan((value as PlanTier) ?? "FREE")}
                allowDeselect={false}
                description={t(plan === "FREE" ? "planHelpFree" : "planHelpPro")}
              />
              <Select
                label={t("status")}
                data={STATUSES.map((value) => ({
                  value,
                  label: tPlatform(`status.${value}`),
                }))}
                value={status}
                onChange={(value) => {
                  const next = (value as StoreStatus) ?? "TRIAL";
                  setStatus(next);
                  if (next === "ACTIVE") {
                    setStatusReason("");
                  }
                }}
                allowDeselect={false}
                description={t(`statusHelp.${status}`)}
              />
            </SimpleGrid>

            {dirtyStatus && status !== "ACTIVE" ? (
              <TextInput
                label={t("statusReason")}
                placeholder={t("statusReasonPlaceholder")}
                description={t("statusReasonHelp")}
                value={statusReason}
                onChange={(event) =>
                  setStatusReason(event.currentTarget.value)
                }
                maxLength={280}
                autoComplete="off"
              />
            ) : null}

            {suspendsStore ? (
              <Alert
                color="yellow"
                variant="light"
                icon={<IconAlertTriangle size={16} />}
                title={t("suspendWarningTitle")}
              >
                {t("suspendWarningBody")}
              </Alert>
            ) : null}

            {downgradesPlan ? (
              <Alert
                color="yellow"
                variant="light"
                icon={<IconAlertTriangle size={16} />}
                title={t("downgradeWarningTitle")}
              >
                {t("downgradeWarningBody")}
              </Alert>
            ) : null}

            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
              {dirty ? (
                <Text size="sm" className={classes.muted}>
                  {t("unsavedChanges")}
                </Text>
              ) : (
                <span />
              )}
              <Button
                type="submit"
                disabled={!dirty || saving || !name.trim()}
                loading={saving}
                className={
                  !dirty || saving || !name.trim()
                    ? classes.disabledAction
                    : undefined
                }
              >
                {t("saveChanges")}
              </Button>
            </Group>
          </Stack>
        </form>
      </Paper>

      <Paper className={classes.card} radius="md" p="lg">
        {store.ownerEmail ? (
          <form onSubmit={handleOwnerSubmit} className={classes.form}>
            <Stack gap="md">
              <div>
                <Title order={3} size="h5">
                  {t("ownerAccessTitle")}
                </Title>
                <Text size="sm" className={classes.muted}>
                  {t("ownerAccessDescription")}
                </Text>
              </div>

              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <TextInput
                  label={t("ownerNameLabel")}
                  value={ownerName}
                  onChange={(event) => {
                    setOwnerName(event.currentTarget.value);
                    setOwnerFieldErrors((current) => ({
                      ...current,
                      name: undefined,
                    }));
                  }}
                  error={
                    ownerFieldErrors.name
                      ? tErrors(ownerFieldErrors.name)
                      : undefined
                  }
                  autoComplete="off"
                />
                <TextInput
                  label={t("ownerEmailLabel")}
                  type="email"
                  value={ownerEmail}
                  onChange={(event) => {
                    setOwnerEmail(event.currentTarget.value);
                    setOwnerFieldErrors((current) => ({
                      ...current,
                      email: undefined,
                    }));
                  }}
                  error={
                    ownerFieldErrors.email
                      ? tErrors(ownerFieldErrors.email)
                      : undefined
                  }
                  description={t("ownerEmailHelp")}
                  autoComplete="off"
                />
              </SimpleGrid>

              <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Group gap="sm" align="center" wrap="wrap">
                  <Button
                    type="button"
                    variant="default"
                    onClick={openPasswordModal}
                  >
                    {t("resetPasswordButton")}
                  </Button>
                  {ownerDirty ? (
                    <Text size="sm" className={classes.muted}>
                      {t("unsavedChanges")}
                    </Text>
                  ) : null}
                </Group>
                <Button
                  type="submit"
                  disabled={!ownerDirty || ownerSaving || !ownerName.trim()}
                  loading={ownerSaving}
                  className={
                    !ownerDirty || ownerSaving || !ownerName.trim()
                      ? classes.disabledAction
                      : undefined
                  }
                >
                  {t("saveOwner")}
                </Button>
              </Group>
            </Stack>
          </form>
        ) : (
          <form onSubmit={handleCreateOwner} className={classes.form}>
            <Stack gap="md">
              <div>
                <Title order={3} size="h5">
                  {t("createOwnerTitle")}
                </Title>
                <Text size="sm" className={classes.muted}>
                  {t("createOwnerDescription")}
                </Text>
              </div>

              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <TextInput
                  label={t("ownerNameLabel")}
                  value={ownerName}
                  onChange={(event) => {
                    setOwnerName(event.currentTarget.value);
                    setNewOwnerErrors((current) => ({
                      ...current,
                      name: undefined,
                    }));
                  }}
                  error={
                    newOwnerErrors.name
                      ? tErrors(newOwnerErrors.name)
                      : undefined
                  }
                  autoComplete="off"
                />
                <TextInput
                  label={t("ownerEmailLabel")}
                  type="email"
                  value={ownerEmail}
                  onChange={(event) => {
                    setOwnerEmail(event.currentTarget.value);
                    setNewOwnerErrors((current) => ({
                      ...current,
                      email: undefined,
                    }));
                  }}
                  error={
                    newOwnerErrors.email
                      ? tErrors(newOwnerErrors.email)
                      : undefined
                  }
                  description={t("initialOwnerEmailHelp")}
                  autoComplete="off"
                />
              </SimpleGrid>

              <Group align="flex-end" gap="xs" wrap="wrap">
                <PasswordInput
                  label={t("initialPasswordLabel")}
                  description={t("initialPasswordHelp")}
                  value={newOwnerPassword}
                  onChange={(event) => {
                    setNewOwnerPassword(event.currentTarget.value);
                    setNewOwnerErrors((current) => ({
                      ...current,
                      password: undefined,
                    }));
                  }}
                  error={
                    newOwnerErrors.password
                      ? tErrors(newOwnerErrors.password)
                      : undefined
                  }
                  autoComplete="new-password"
                  name="new-owner-password"
                  style={{ flex: 1, minWidth: 260 }}
                />
                <Button
                  type="button"
                  variant="default"
                  leftSection={<IconRefresh size={16} />}
                  onClick={() => {
                    setNewOwnerPassword(generatePassword());
                    setNewOwnerErrors((current) => ({
                      ...current,
                      password: undefined,
                    }));
                  }}
                >
                  {t("generatePassword")}
                </Button>
              </Group>

              <Group justify="flex-end">
                <Button
                  type="submit"
                  loading={newOwnerPending}
                  disabled={
                    !ownerName.trim() ||
                    !ownerEmail.trim() ||
                    newOwnerPassword.length < 8
                  }
                >
                  {t("createOwnerButton")}
                </Button>
              </Group>
            </Stack>
          </form>
        )}
      </Paper>

      <Paper
        shadow={store.canDelete ? "md" : undefined}
        withBorder={!store.canDelete}
        radius="md"
        p="lg"
        className={store.canDelete ? classes.dangerCard : undefined}
      >
        {store.canDelete ? (
          <Stack gap="sm">
            <Title order={2} size="h4">
              {t("dangerTitle")}
            </Title>
            <Text size="sm" className={classes.muted}>
              {t("deleteDescription")}
            </Text>
            <Text size="sm">{t("deleteCounts", store.counts)}</Text>
            <Text size="sm" className={classes.muted}>
              {t("deleteReleases", { slug: store.slug })}
            </Text>
            <Button
              color="red"
              variant="light"
              leftSection={<IconTrash size={16} />}
              onClick={deleteModal.open}
              w="fit-content"
            >
              {t("deleteButton")}
            </Button>
          </Stack>
        ) : (
          <Group align="flex-start" gap="md" wrap="nowrap">
            <ThemeIcon variant="light" color="gray" size="lg" radius="md">
              <IconLock size={18} />
            </ThemeIcon>
            <div>
              <Title order={2} size="h4">
                {t("protectedTitle")}
              </Title>
              <Text size="sm" className={classes.muted}>
                {t("protectedBody")}
              </Text>
            </div>
          </Group>
        )}
      </Paper>

      <Modal
        opened={confirmOpen}
        onClose={confirmModal.close}
        title={t("confirmTitle")}
        centered
        size="sm"
      >
        <Stack gap="md">
          <div>
            <Text size="sm">{t("confirmCount", { count: changeCount })}</Text>
            <Stack gap={6} mt="xs">
              {dirtyName ? (
                <ChangeRow
                  label={t("renameLabel")}
                  from={store.name}
                  to={name.trim()}
                />
              ) : null}
              {dirtyPlan ? (
                <ChangeRow
                  label={t("plan")}
                  from={tPlatform(`plan.${store.plan}`)}
                  to={tPlatform(`plan.${plan}`)}
                />
              ) : null}
              {dirtyStatus ? (
                <ChangeRow
                  label={t("status")}
                  from={tPlatform(`status.${store.status}`)}
                  to={tPlatform(`status.${status}`)}
                />
              ) : null}
            </Stack>
          </div>
          {dirtyStatus && statusReason.trim() ? (
            <Text size="sm">
              <Text component="span" fw={600} inherit>
                {t("statusReason")}:
              </Text>{" "}
              {statusReason.trim()}
            </Text>
          ) : null}
          {suspendsStore ? (
            <Alert
              color="yellow"
              variant="light"
              icon={<IconAlertTriangle size={16} />}
              title={t("suspendWarningTitle")}
            >
              {t("suspendWarningBody")}
            </Alert>
          ) : null}
          {downgradesPlan ? (
            <Alert
              color="yellow"
              variant="light"
              icon={<IconAlertTriangle size={16} />}
              title={t("downgradeWarningTitle")}
            >
              {t("downgradeWarningBody")}
            </Alert>
          ) : null}
          <Group justify="flex-end">
            <Button
              variant="default"
              onClick={confirmModal.close}
              disabled={saving}
            >
              {t("cancel")}
            </Button>
            <Button
              loading={saving}
              onClick={() => {
                confirmModal.close();
                void applyChanges();
              }}
            >
              {t("confirmApply")}
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={passwordOpen}
        onClose={closePasswordModal}
        title={t("passwordModalTitle")}
        centered
        size="md"
      >
        {passwordDone ? (
          <Stack gap="md">
            <Alert
              color="green"
              variant="light"
              icon={<IconCheck size={16} />}
              title={t("passwordDoneTitle")}
              role="status"
              aria-live="polite"
            >
              {t("passwordDoneBody")}
            </Alert>
            <Group justify="space-between" gap="sm" wrap="nowrap">
              <Text size="sm" ff="monospace" style={{ wordBreak: "break-all" }}>
                {password}
              </Text>
              <CopyButton value={password} timeout={2000}>
                {({ copied, copy }) => (
                  <Button
                    variant="default"
                    size="compact-sm"
                    leftSection={
                      copied ? <IconCheck size={14} /> : <IconCopy size={14} />
                    }
                    onClick={copy}
                  >
                    {copied ? t("copied") : t("copyPassword")}
                  </Button>
                )}
              </CopyButton>
            </Group>
            <Group justify="flex-end">
              <Button onClick={closePasswordModal}>{t("done")}</Button>
            </Group>
          </Stack>
        ) : (
          <form onSubmit={handlePasswordSubmit}>
            <Stack gap="md">
              <div>
                <Text size="sm" className={classes.muted}>
                  {t("passwordModalHelp")}
                </Text>
                <Text size="sm" mt={6}>
                  <Text component="span" fw={600} inherit>
                    {t("passwordModalOwner")}:
                  </Text>{" "}
                  {ownerLabel}
                </Text>
              </div>

              <Group align="flex-end" gap="xs" wrap="nowrap">
                <PasswordInput
                  label={t("resetPasswordLabel")}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.currentTarget.value);
                    setPasswordError(null);
                  }}
                  error={passwordError ? tErrors(passwordError) : undefined}
                  autoComplete="new-password"
                  name="new-owner-password"
                  style={{ flex: 1 }}
                />
                <Button
                  type="button"
                  variant="default"
                  leftSection={<IconRefresh size={16} />}
                  onClick={() => {
                    setPassword(generatePassword());
                    setPasswordError(null);
                  }}
                >
                  {t("generatePassword")}
                </Button>
              </Group>

              <TextInput
                label={t("typeToConfirm", { value: store.slug })}
                value={passwordConfirm}
                onChange={(event) => {
                  setPasswordConfirm(event.currentTarget.value);
                  setPasswordConfirmError(false);
                }}
                error={passwordConfirmError ? t("confirmMismatch") : undefined}
                autoComplete="off"
              />

              <Group justify="flex-end">
                <Button
                  type="button"
                  variant="default"
                  onClick={closePasswordModal}
                  disabled={passwordPending}
                >
                  {t("cancel")}
                </Button>
                <Button
                  type="submit"
                  loading={passwordPending}
                  disabled={
                    password.length < 8 ||
                    passwordConfirm.trim().toLowerCase() !== store.slug
                  }
                >
                  {t("resetPasswordButton")}
                </Button>
              </Group>
            </Stack>
          </form>
        )}
      </Modal>

      <Modal
        opened={ownerConfirmOpen}
        onClose={() => {
          ownerConfirmModal.close();
          setOwnerConfirmValue("");
          setOwnerConfirmError(false);
        }}
        title={t("ownerEmailConfirmTitle")}
        centered
        size="sm"
      >
        <form
          className={classes.form}
          onSubmit={(event) => {
            event.preventDefault();
            if (!ownerSaving) {
              handleOwnerConfirm();
            }
          }}
        >
          <Stack gap="md">
            <Text size="sm" className={classes.muted}>
              {t("ownerEmailConfirmHelp")}
            </Text>
            <Stack gap={6}>
              {ownerNameDirty ? (
                <ChangeRow
                  label={t("ownerNameLabel")}
                  from={store.ownerName ?? "—"}
                  to={ownerName.trim()}
                />
              ) : null}
              <ChangeRow
                label={t("ownerEmailLabel")}
                from={store.ownerEmail ?? "—"}
                to={ownerEmail.trim().toLowerCase()}
              />
            </Stack>
            {ownerFieldErrors.email || ownerFieldErrors.name ? (
              <Alert color="red" variant="light">
                {tErrors(
                  ownerFieldErrors.email ?? ownerFieldErrors.name ?? "unknown"
                )}
              </Alert>
            ) : null}
            <TextInput
              label={t("typeToConfirm", {
                value: ownerEmail.trim().toLowerCase(),
              })}
              value={ownerConfirmValue}
              onChange={(event) => {
                setOwnerConfirmValue(event.currentTarget.value);
                setOwnerConfirmError(false);
              }}
              error={ownerConfirmError ? t("confirmMismatch") : undefined}
              autoComplete="off"
            />
            <Group justify="flex-end">
              <Button
                type="button"
                variant="default"
                onClick={() => {
                  ownerConfirmModal.close();
                  setOwnerConfirmValue("");
                  setOwnerConfirmError(false);
                }}
                disabled={ownerSaving}
              >
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                loading={ownerSaving}
                disabled={
                  ownerConfirmValue.trim().toLowerCase() !==
                  ownerEmail.trim().toLowerCase()
                }
              >
                {t("saveOwner")}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      <Modal
        opened={createdOwner !== null}
        onClose={() => setCreatedOwner(null)}
        title={t("ownerCreatedTitle")}
        centered
        size="md"
      >
        {createdOwner ? (
          <Stack gap="md">
            <Text size="sm" className={classes.muted}>
              {t("ownerCreatedBody", { email: createdOwner.email })}
            </Text>
            <Group justify="space-between" gap="sm" wrap="nowrap">
              <Text size="sm" ff="monospace" style={{ wordBreak: "break-all" }}>
                {createdOwner.password}
              </Text>
              <CopyButton value={createdOwner.password} timeout={2000}>
                {({ copied, copy }) => (
                  <Button
                    variant="default"
                    size="compact-sm"
                    leftSection={
                      copied ? <IconCheck size={14} /> : <IconCopy size={14} />
                    }
                    onClick={copy}
                  >
                    {copied ? t("copied") : t("copyPassword")}
                  </Button>
                )}
              </CopyButton>
            </Group>
            <Group justify="flex-end">
              <Button onClick={() => setCreatedOwner(null)}>{t("done")}</Button>
            </Group>
          </Stack>
        ) : null}
      </Modal>

      <Modal
        opened={deleteOpen}
        onClose={() => {
          deleteModal.close();
          setDeleteError(null);
        }}
        title={t("deleteConfirmTitle")}
        centered
        size="sm"
      >
        <form
          className={classes.form}
          onSubmit={(event) => {
            event.preventDefault();
            if (
              !deletePending &&
              deleteConfirm.trim().toLowerCase() === store.slug
            ) {
              void handleDelete();
            }
          }}
        >
        <Stack gap="md">
          <Text size="sm">
            {t.rich("deleteConfirm", {
              name: store.name,
              strong: (chunks) => (
                <Text component="span" fw={600} inherit>
                  {chunks}
                </Text>
              ),
            })}
          </Text>
          <Text size="sm">{t("deleteCounts", store.counts)}</Text>
          <Text size="sm" className={classes.muted}>
            {t("deleteReleases", { slug: store.slug })}
          </Text>
          <TextInput
            label={t("typeToConfirm", { value: store.slug })}
            value={deleteConfirm}
            onChange={(event) => {
              setDeleteConfirm(event.currentTarget.value);
              setDeleteError(null);
            }}
            error={deleteError ? tErrors(deleteError) : undefined}
            autoComplete="off"
          />
          <Group justify="flex-end">
            <Button
              variant="default"
              onClick={() => {
                deleteModal.close();
                setDeleteError(null);
              }}
              disabled={deletePending}
            >
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              color="red"
              loading={deletePending}
              disabled={deleteConfirm.trim().toLowerCase() !== store.slug}
            >
              {t("deleteButton")}
            </Button>
          </Group>
        </Stack>
        </form>
      </Modal>
    </Stack>
  );
}

function ChangeRow({
  label,
  from,
  to,
}: {
  label: string;
  from: string;
  to: string;
}) {
  return (
    <Group justify="space-between" gap="md" align="baseline" wrap="nowrap">
      <Text size="sm" className={classes.muted}>
        {label}
      </Text>
      <Text size="sm" ta="right">
        {from} → {to}
      </Text>
    </Group>
  );
}
