import { Button, Group, Stack } from "@mantine/core";
import { getTranslations } from "next-intl/server";

import type { CategoryNode } from "@/lib/catalog";
import {
  buildCatalogHref,
  type CatalogQuery,
} from "@/lib/catalog-filters";

/**
 * Catalog category filters. Top-level categories stay in one row; when Vinos
 * or one of its children is active, its children appear in a quieter sub-row.
 */
export async function CategoryNav({
  categories,
  activeSlug,
  query,
}: {
  categories: CategoryNode[];
  activeSlug?: string;
  query: CatalogQuery;
}) {
  const t = await getTranslations("Catalog");

  const roots = [...categories].sort(
    (a, b) =>
      b.children.length - a.children.length || a.name.localeCompare(b.name)
  );
  const activeRoot = roots.find(
    (root) =>
      root.slug === activeSlug ||
      root.children.some((child) => child.slug === activeSlug)
  );
  return (
    <Stack component="nav" gap="sm" aria-label={t("categories")}>
      <Group gap="xs" wrap="wrap">
        <Button
          component="a"
          href={buildCatalogHref(query, { category: undefined })}
          variant={!activeSlug ? "filled" : "light"}
          color="wine"
          radius="xl"
          size="sm"
          tt="none"
          aria-current={!activeSlug ? "page" : undefined}
        >
          {t("all")}
        </Button>

        {roots.map((root) => {
          const isActiveRoot = activeRoot?.slug === root.slug;
          const isExactRoot = root.slug === activeSlug;

          return (
            <Button
              key={root.id}
              component="a"
              href={buildCatalogHref(query, { category: root.slug })}
              variant={isExactRoot ? "filled" : "light"}
              color="wine"
              radius="xl"
              size="sm"
              tt="none"
              fw={isActiveRoot && !isExactRoot ? 600 : undefined}
              aria-current={isExactRoot ? "page" : undefined}
            >
              {root.name}
            </Button>
          );
        })}
      </Group>

      {activeRoot && activeRoot.children.length > 0 ? (
        <Group gap={4} wrap="wrap">
          {activeRoot.children.map((child) => {
            const isActive = child.slug === activeSlug;

            return (
              <Button
                key={child.id}
                component="a"
                href={buildCatalogHref(query, { category: child.slug })}
                variant={isActive ? "filled" : "subtle"}
                color="wine"
                radius="xl"
                size="sm"
                tt="none"
                styles={{ root: { paddingInline: 10 } }}
                aria-current={isActive ? "page" : undefined}
              >
                {child.name}
              </Button>
            );
          })}
        </Group>
      ) : null}
    </Stack>
  );
}
