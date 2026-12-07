import { Container } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminNav } from "@/components/admin/AdminNav";

import classes from "./AdminLayout.module.css";

export async function generateMetadata({ params }: LayoutProps<"/[locale]/admin">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("admin") };
}

/**
 * Admin area shell: its own back-office header, a collapsible side navigation
 * on desktop, and the section content. Individual pages perform their own
 * `requireRole("STORE_ADMIN")` guard close to the data; this layout stays
 * presentational so it can remain part of the static shell.
 */
export default function AdminLayout({ children }: LayoutProps<"/[locale]/admin">) {
  return (
    <>
      <AdminHeader />
      <Container size="lg" py="md">
        <div className={classes.layout}>
          <AdminNav />
          <div className={classes.content}>{children}</div>
        </div>
      </Container>
    </>
  );
}
