import { notFound } from "next/navigation";
import { Group, Paper, Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { DeleteUserButton } from "@/components/admin/DeleteUserButton";
import { ResetUserPasswordButton } from "@/components/admin/ResetUserPasswordButton";
import { SendVerificationEmailButton } from "@/components/admin/SendVerificationEmailButton";
import { UserForm } from "@/components/admin/UserForm";
import adminClasses from "@/components/admin/admin.module.css";
import { Link } from "@/i18n/navigation";
import { requireRole } from "@/lib/roles";
import type { UserInput } from "@/lib/user-actions";
import { getAdminUser } from "@/lib/users";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/users/[id]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminEditUser") };
}

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

export default async function EditUserPage(
  props: PageProps<"/[locale]/admin/users/[id]">
) {
  const me = await requireRole("STORE_ADMIN");
  const { id } = await props.params;
  const user = await getAdminUser(id);

  if (!user) {
    notFound();
  }

  const t = await getTranslations("AdminUserPage");
  const initialValues: UserInput = {
    name: user.name ?? "",
    email: user.email,
    role: user.role,
    emailVerified: user.emailVerifiedAt !== null,
    phone: user.phone ?? "",
    whatsappUrl: user.whatsappUrl ?? "",
    taxId: user.taxId ?? "",
    address: user.address ?? "",
    country: user.country ?? "",
    website: user.website ?? "",
    paymentTerms: user.paymentTerms ?? "",
    notes: user.notes ?? "",
  };

  const isSelf = user.id === me.id;
  const canDelete = !isSelf && user.orderCount === 0;
  // Only accounts that never chose a password can be activated by invite.
  const needsInvite = user.emailVerifiedAt === null && !user.hasPassword;

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Link href="/admin/users" style={{ textDecoration: "none" }}>
          <Text component="span" size="sm" className={adminClasses.muted}>
            {t("backToUsers")}
          </Text>
        </Link>

        <Title order={1} mt={12}>
          {t("editTitle")}
        </Title>
        <Text className={adminClasses.muted}>
          {t.rich("editSubtitle", {
            email: user.email,
            strong: (chunks) => (
              <Text component="span" inherit fw={600}>
                {chunks}
              </Text>
            ),
          })}
        </Text>
      </div>

      {needsInvite ? (
        <Paper withBorder p="md" radius="md">
          <Group justify="space-between" align="center" wrap="wrap" gap="md">
            <div>
              <Title order={2} size="h5">
                {t("inviteTitle")}
              </Title>
              <Text size="sm" className={adminClasses.muted}>
                {t("inviteDescription")}
              </Text>
            </div>
            <SendVerificationEmailButton userId={user.id} email={user.email} />
          </Group>
        </Paper>
      ) : null}

      <Paper withBorder p="md" radius="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="md">
          <div>
            <Title order={2} size="h5">
              {t("passwordTitle")}
            </Title>
            <Text size="sm" className={adminClasses.muted}>
              {t("passwordDescription")}
            </Text>
          </div>
          <ResetUserPasswordButton userId={user.id} email={user.email} />
        </Group>
      </Paper>

      <UserForm
        userId={user.id}
        initialValues={initialValues}
        isSelf={isSelf}
        hasPassword={user.hasPassword}
      />

      <Paper
        withBorder
        p="md"
        radius="md"
        style={{ borderColor: "var(--mantine-color-red-6)" }}
      >
        <Group justify="space-between" align="center" wrap="wrap" gap="md">
          <div>
            <Title order={2} size="h5" c="red">
              {t("dangerTitle")}
            </Title>
            <Text size="sm" className={adminClasses.muted}>
              {canDelete
                ? t("dangerDescription")
                : isSelf
                  ? t("dangerBlockedSelf")
                  : t("dangerBlockedOrders")}
            </Text>
          </div>
          {canDelete ? (
            <DeleteUserButton
              userId={user.id}
              email={user.email}
              size="sm"
              redirectTo="/admin/users"
            />
          ) : null}
        </Group>
      </Paper>
    </Stack>
  );
}
