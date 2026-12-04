import { Button, Text } from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { getSession } from "@/lib/auth";

import classes from "./SiteHeader.module.css";

/**
 * Session-aware Platform navigation item. Only platform owners/admins see this
 * link. Must be rendered inside a `<Suspense>` boundary.
 */
interface PlatformNavLinkProps {
  mobile?: boolean;
}

export async function PlatformNavLink({ mobile = false }: PlatformNavLinkProps) {
  const session = await getSession();

  if (session?.role !== "PLATFORM_ADMIN") {
    return null;
  }

  const locale = await getLocale();
  const t = await getTranslations("Header");

  if (mobile) {
    return (
      <Button
        component="a"
        href={`/${locale}/platform`}
        variant="subtle"
        radius="md"
        fullWidth
        justify="flex-start"
      >
        {t("platform")}
      </Button>
    );
  }

  return (
    <Link href="/platform" style={{ textDecoration: "none" }}>
      <Text component="span" size="sm" className={classes.navLink}>
        {t("platform")}
      </Text>
    </Link>
  );
}
