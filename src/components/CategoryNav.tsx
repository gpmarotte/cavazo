import Link from "next/link";
import { Badge, Group } from "@mantine/core";

import type { CategoryNode } from "@/lib/catalog";

function Pill({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link href={href} style={{ textDecoration: "none" }}>
      <Badge
        variant={active ? "filled" : "light"}
        color="wine"
        size="lg"
        radius="xl"
        tt="none"
        style={{ cursor: "pointer" }}
      >
        {label}
      </Badge>
    </Link>
  );
}

/**
 * Category filter navigation: an "All" pill plus the category tree flattened
 * into pills (parents followed by their children).
 */
export function CategoryNav({
  categories,
  activeSlug,
}: {
  categories: CategoryNode[];
  activeSlug?: string;
}) {
  const items: { href: string; label: string; active: boolean }[] = [
    { href: "/catalog", label: "All", active: !activeSlug },
  ];

  for (const category of categories) {
    items.push({
      href: `/catalog?category=${category.slug}`,
      label: category.name,
      active: activeSlug === category.slug,
    });
    for (const child of category.children) {
      items.push({
        href: `/catalog?category=${child.slug}`,
        label: child.name,
        active: activeSlug === child.slug,
      });
    }
  }

  return (
    <Group gap="xs" wrap="wrap">
      {items.map((item) => (
        <Pill key={item.href} {...item} />
      ))}
    </Group>
  );
}
