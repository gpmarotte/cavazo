import { Container } from "@mantine/core";

import { SiteHeader } from "@/components/SiteHeader";
import { CartView } from "@/components/cart/CartView";

export const metadata = {
  title: "Cart — Cavazo",
};

/**
 * Customer cart page. Route protection happens in the Proxy (redirects
 * unauthenticated users to `/login`); the checkout action re-verifies auth.
 * The page itself stays presentational — the cart state is client-side.
 */
export default function CartPage() {
  return (
    <div>
      <SiteHeader />
      <Container size="lg" py={40}>
        <CartView />
      </Container>
    </div>
  );
}
