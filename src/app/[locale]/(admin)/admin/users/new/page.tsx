import { Stack, Text, Title } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { NewUserForm } from "@/components/admin/NewUserForm";
import adminClasses from "@/components/admin/admin.module.css";
import { Link } from "@/i18n/navigation";
import { requireRole } from "@/lib/roles";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/users/new">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminNewUser") };
}

export const instant = false;

export default async function NewUserPage() {
  await requireRole("STORE_ADMIN");
  const t = await getTranslations("AdminUserPage");

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Link href="/admin/users" style={{ textDecoration: "none" }}>
          <Text component="span" size="sm" className={adminClasses.muted}>
            {t("backToUsers")}
          </Text>
        </Link>

        <Title order={1} mt={12}>
          {t("newTitle")}
        </Title>
        <Text className={adminClasses.muted}>{t("newSubtitle")}</Text>
      </div>

      <NewUserForm />
    </Stack>
  );
}
