import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { SignupForm } from "./signup-form";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/signup">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("signup") };
}

/**
 * Signup page. Authentication state is handled by the Proxy (`src/proxy.ts`),
 * which redirects already-authenticated users away from this route, so this
 * page stays static and only renders the signup form.
 */
export default function SignupPage() {
  return <SignupForm />;
}
