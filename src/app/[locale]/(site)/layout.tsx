import type { ReactNode } from "react";

import { SiteHeader } from "@/components/SiteHeader";

/**
 * Public storefront shell. The admin area lives in a sibling route group with
 * its own header, so the cart and marketing navigation never render there.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  );
}
