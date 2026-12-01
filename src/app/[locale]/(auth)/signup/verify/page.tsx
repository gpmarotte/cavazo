import { Suspense } from "react";
import type { Metadata } from "next";
import { Center, Container, Loader } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { VerifyContent } from "./verify-content";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/signup/verify">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("verifyEmail") };
}

/**
 * Verification landing page. Reads the token from `searchParams` and the
 * database, so it streams in behind a `<Suspense>` boundary (Cache Components).
 */
export default function VerifyEmailPage(
  props: PageProps<"/[locale]/signup/verify">
) {
  return (
    <Suspense
      fallback={
        <Container size={420} py={120}>
          <Center>
            <Loader />
          </Center>
        </Container>
      }
    >
      <VerifyContent searchParams={props.searchParams} />
    </Suspense>
  );
}
