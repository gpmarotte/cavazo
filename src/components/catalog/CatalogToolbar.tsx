"use client";

import {
  Box,
  Button,
  Drawer,
  Group,
  Select,
  Stack,
  Text,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconAdjustmentsHorizontal } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import {
  buildCatalogHref,
  CATALOG_SORTS,
  hasActiveFilters,
  PRICE_BANDS,
  type CatalogQuery,
  type CatalogSort,
  type PriceBandKey,
} from "@/lib/catalog-filters";

const muted = {
  color: "var(--mantine-color-text)",
  opacity: 0.7,
};

const SORT_LABELS: Record<CatalogSort, string> = {
  "wine-first": "sortWineFirst",
  "price-asc": "sortPriceAsc",
  "price-desc": "sortPriceDesc",
  "name-asc": "sortName",
};

/** Catalog filters, sort, and result count. URL-backed; no local filter state. */
export function CatalogToolbar({
  query,
  producers,
  regions,
  varietals,
  resultCount,
}: {
  query: CatalogQuery;
  producers: string[];
  regions: string[];
  varietals: string[];
  resultCount: number;
}) {
  const t = useTranslations("Catalog");
  const router = useRouter();
  const [opened, { open, close }] = useDisclosure(false);
  const activeFacetCount = [
    query.producer,
    query.region,
    query.varietal,
    query.price,
  ].filter(Boolean).length;

  const update = (overrides: Partial<CatalogQuery>) => {
    router.push(buildCatalogHref(query, overrides));
  };

  const producerData = [
    { value: "all", label: t("allProducers") },
    ...producers.map((producer) => ({ value: producer, label: producer })),
  ];
  const regionData = [
    { value: "all", label: t("allRegions") },
    ...regions.map((region) => ({ value: region, label: region })),
  ];
  const varietalData = [
    { value: "all", label: t("allVarietals") },
    ...varietals.map((varietal) => ({ value: varietal, label: varietal })),
  ];
  const priceData = [
    { value: "all", label: t("allPrices") },
    ...PRICE_BANDS.map((band) => ({
      value: band.key,
      label: t(`priceBands.${band.key}`),
    })),
  ];
  const sortData = CATALOG_SORTS.map((sort) => ({
    value: sort,
    label: t(SORT_LABELS[sort]),
  }));

  const controls = (
    <Stack gap="md">
      {producers.length > 0 ? (
        <Select
          label={t("producer")}
          data={producerData}
          value={query.producer ?? "all"}
          onChange={(value) =>
            update({
              producer: value && value !== "all" ? value : undefined,
            })
          }
          size="md"
          searchable
        />
      ) : null}

      {regions.length > 0 ? (
        <Select
          label={t("region")}
          data={regionData}
          value={query.region ?? "all"}
          onChange={(value) =>
            update({
              region: value && value !== "all" ? value : undefined,
            })
          }
          size="md"
          searchable
        />
      ) : null}

      {varietals.length > 0 ? (
        <Select
          label={t("varietal")}
          data={varietalData}
          value={query.varietal ?? "all"}
          onChange={(value) =>
            update({
              varietal: value && value !== "all" ? value : undefined,
            })
          }
          size="md"
          searchable
        />
      ) : null}

      <Select
        label={t("price")}
        data={priceData}
        value={query.price ?? "all"}
        onChange={(value) =>
          update({
            price:
              value && value !== "all"
                ? (value as PriceBandKey)
                : undefined,
          })
        }
        size="md"
      />

      <Select
        label={t("sort")}
        data={sortData}
        value={query.sort ?? "wine-first"}
        onChange={(value) => {
          if (value) update({ sort: value as CatalogSort });
        }}
        size="md"
      />

      {hasActiveFilters(query) ? (
        <Button
          variant="subtle"
          color="wine"
          onClick={() =>
            update({
              category: undefined,
              producer: undefined,
              region: undefined,
              varietal: undefined,
              price: undefined,
            })
          }
        >
          {t("clearFilters")}
        </Button>
      ) : null}
    </Stack>
  );

  return (
    <>
      <Box visibleFrom="md">
        <Group justify="space-between" align="flex-end" gap="md">
          <Group align="flex-end" gap="sm" wrap="wrap">
            {producers.length > 0 ? (
              <Select
                label={t("producer")}
                data={producerData}
                value={query.producer ?? "all"}
                onChange={(value) =>
                  update({
                    producer:
                      value && value !== "all" ? value : undefined,
                  })
                }
                size="md"
                w={170}
                searchable
              />
            ) : null}

            {regions.length > 0 ? (
              <Select
                label={t("region")}
                data={regionData}
                value={query.region ?? "all"}
                onChange={(value) =>
                  update({
                    region:
                      value && value !== "all" ? value : undefined,
                  })
                }
                size="md"
                w={170}
                searchable
              />
            ) : null}

            {varietals.length > 0 ? (
              <Select
                label={t("varietal")}
                data={varietalData}
                value={query.varietal ?? "all"}
                onChange={(value) =>
                  update({
                    varietal:
                      value && value !== "all" ? value : undefined,
                  })
                }
                size="md"
                w={170}
                searchable
              />
            ) : null}

            <Select
              label={t("price")}
              data={priceData}
              value={query.price ?? "all"}
              onChange={(value) =>
                update({
                  price:
                    value && value !== "all"
                      ? (value as PriceBandKey)
                      : undefined,
                })
              }
              size="md"
              w={170}
            />

            <Select
              label={t("sort")}
              data={sortData}
              value={query.sort ?? "wine-first"}
              onChange={(value) => {
                if (value) update({ sort: value as CatalogSort });
              }}
              size="md"
              w={190}
            />

            {hasActiveFilters(query) ? (
              <Button
                variant="subtle"
                color="wine"
                size="md"
                onClick={() =>
                  update({
                    category: undefined,
                    producer: undefined,
                    region: undefined,
                    varietal: undefined,
                    price: undefined,
                  })
                }
              >
                {t("clearFilters")}
              </Button>
            ) : null}
          </Group>

          <Text size="sm" style={muted} aria-live="polite">
            {t("resultCount", { count: resultCount })}
          </Text>
        </Group>
      </Box>

      <Box hiddenFrom="md">
        <Group justify="space-between" align="center" gap="md">
          <Text size="sm" style={muted} aria-live="polite">
            {t("resultCount", { count: resultCount })}
          </Text>
          <Button
            variant="default"
            size="md"
            leftSection={<IconAdjustmentsHorizontal size={16} />}
            rightSection={
              activeFacetCount > 0 ? (
                <Text size="xs" fw={700} c="wine">
                  {activeFacetCount}
                </Text>
              ) : undefined
            }
            onClick={open}
          >
            {t("filters")}
          </Button>
        </Group>

        <Drawer
          opened={opened}
          onClose={close}
          position="bottom"
          size="lg"
          title={t("filters")}
        >
          <Stack gap="md">
            {controls}
            <Button onClick={close} fullWidth size="md">
              {t("done")}
            </Button>
          </Stack>
        </Drawer>
      </Box>
    </>
  );
}
