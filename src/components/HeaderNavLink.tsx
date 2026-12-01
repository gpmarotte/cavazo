"use client";

import { Text } from "@mantine/core";

import { Link, usePathname } from "@/i18n/navigation";

import classes from "./SiteHeader.module.css";

/** Desktop navigation link that marks the current section. */
export function HeaderNavLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  const pathname = usePathname();
  const active =
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      style={{ textDecoration: "none" }}
      aria-current={active ? "page" : undefined}
    >
      <Text
        component="span"
        size="sm"
        className={active ? classes.navLinkActive : classes.navLink}
      >
        {label}
      </Text>
    </Link>
  );
}
