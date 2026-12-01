import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LoginForm } from "./login-form";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/login">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("login") };
}

/**
 * Login page. Authentication state is handled by the Proxy (`src/proxy.ts`),
 * which redirects already-authenticated users away from this route, so this
 * page stays static and only renders the login form.
 */
export default function LoginPage() {
  return <LoginForm />;
}
