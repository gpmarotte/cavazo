import { Button } from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";

import { getSession } from "@/lib/auth";

/**
 * Sign-up entry for the mobile drawer. Anonymous visitors see it; signed-in
 * users already have an account action in the header. Must be rendered inside
 * a `<Suspense>` boundary.
 */
export async function MobileAccountLink() {
  const session = await getSession();
  if (session?.userId) {
    return null;
  }

  const locale = await getLocale();
  const t = await getTranslations("Header");

  return (
    <Button
      component="a"
      href={`/${locale}/signup`}
      variant="subtle"
      radius="md"
      fullWidth
      justify="flex-start"
    >
      {t("signUp")}
    </Button>
  );
}
