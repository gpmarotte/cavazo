import type { ReactNode } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";

import { SiteHeader } from "@/components/SiteHeader";
import { getBrandName } from "@/lib/store";
import { getStoreHeadline } from "@/lib/store-title";

import classes from "./layout.module.css";

// Tenant branding and the session-aware header resolve per request (the store
// is read from the host via `connection()`), so this layout cannot ship
// instantly. Pages under it are still validated individually.
export const instant = false;

/**
 * Public storefront shell. The admin area lives in a sibling route group with
 * its own header, so the cart and marketing navigation never render there.
 *
 * Pages here return only their own name as the title; the template adds the
 * store's brand, so every storefront tab reads "Page — Brand".
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const [brandName, headline] = await Promise.all([
    getBrandName(),
    getStoreHeadline(locale),
  ]);

  return {
    title: {
      default: `${brandName} — ${headline}`,
      template: `%s — ${brandName}`,
    },
  };
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className={classes.content}>{children}</div>
    </>
  );
}
