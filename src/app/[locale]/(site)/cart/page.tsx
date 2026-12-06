import { Container } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import { CartView } from "@/components/cart/CartView";
import { getStoreCurrency } from "@/lib/store";

export async function generateMetadata({ params }: PageProps<"/[locale]/cart">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("cart") };
}

// Currency is read from store settings at request time.
export const instant = false;

/**
 * Customer cart page. Route protection happens in the Proxy (redirects
 * unauthenticated users to `/login`); the checkout action re-verifies auth.
 * The page itself stays presentational — the cart state is client-side.
 */
export default async function CartPage() {
  const currency = await getStoreCurrency();

  return (
    <div>
      <Container size="lg" py={40}>
        <CartView currency={currency} />
      </Container>
    </div>
  );
}
