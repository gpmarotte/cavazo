import { Button, Text } from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { getSession } from "@/lib/auth";

import classes from "./SiteHeader.module.css";

/**
 * Session-aware Admin navigation item. Only administrators see this link.
 * Must be rendered inside a `<Suspense>` boundary.
 */
interface AdminNavLinkProps {
  mobile?: boolean;
}

export async function AdminNavLink({ mobile = false }: AdminNavLinkProps) {
  const session = await getSession();

  if (session?.role !== "STORE_ADMIN") {
    return null;
  }

  const locale = await getLocale();
  const t = await getTranslations("Header");

  if (mobile) {
    return (
      <Button
        component="a"
        href={`/${locale}/admin`}
        variant="subtle"
        radius="md"
        fullWidth
        justify="flex-start"
      >
        {t("admin")}
      </Button>
    );
  }

  return (
    <Link href="/admin" style={{ textDecoration: "none" }}>
      <Text component="span" size="sm" className={classes.navLink}>
        {t("admin")}
      </Text>
    </Link>
  );
}
