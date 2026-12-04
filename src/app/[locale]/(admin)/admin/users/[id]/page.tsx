import { notFound } from "next/navigation";
import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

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
  };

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

      <UserForm
        userId={user.id}
        initialValues={initialValues}
        isSelf={user.id === me.id}
      />
    </Stack>
  );
}
