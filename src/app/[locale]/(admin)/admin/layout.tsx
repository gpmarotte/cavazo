import { Container } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { AdminNav } from "@/components/admin/AdminNav";

export async function generateMetadata({ params }: LayoutProps<"/[locale]/admin">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("admin") };
}

/**
 * Admin area shell: secondary navigation below the global site header.
 * Individual pages perform their own `requireRole("ADMIN")` guard close to the
 * data; this layout stays presentational so it can remain part of the static shell.
 */
export default function AdminLayout({ children }: LayoutProps<"/[locale]/admin">) {
  return (
    <Container size="lg" py="md">
      <AdminNav />
      <div>{children}</div>
    </Container>
  );
}
