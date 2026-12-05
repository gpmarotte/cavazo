import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { connection } from "next/server";

import { SignupForm } from "./signup-form";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/signup">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("signup") };
}

/**
 * Signup page. Authentication state is handled by the Proxy (`src/proxy.ts`),
 * which redirects already-authenticated users away from this route. The form
 * stays prerendered; the dynamic marker keeps the layout's store-scoped
 * metadata from blocking the prerender.
 */
async function DynamicMarker() {
  await connection();
  return null;
}

export default function SignupPage() {
  return (
    <>
      <SignupForm />
      <Suspense fallback={null}>
        <DynamicMarker />
      </Suspense>
    </>
  );
}
