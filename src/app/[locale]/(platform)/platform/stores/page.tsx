import {
  Box,
  Button,
  Group,
  Stack,
  Table,
  TableScrollContainer,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Text,
  Title,
} from "@mantine/core";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { StoreFilters } from "@/components/platform/StoreFilters";
import { StoreStatusLabel } from "@/components/platform/StoreStatusLabel";
import classes from "@/components/platform/platform.module.css";
import type { StoreStatus } from "@/generated/prisma/enums";
import { Link } from "@/i18n/navigation";
import { getStoresList } from "@/lib/platform";

const STATUSES: StoreStatus[] = ["TRIAL", "ACTIVE", "PAST_DUE", "SUSPENDED"];

const NUMERIC_CELL = {
  textAlign: "right" as const,
  fontVariantNumeric: "tabular-nums" as const,
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function PlatformStoresPage(
  props: PageProps<"/[locale]/platform/stores">
) {
  const params = await props.searchParams;
  const search = first(params.q) ?? "";
  const statusParam = first(params.status);
  const status = STATUSES.includes(statusParam as StoreStatus)
    ? (statusParam as StoreStatus)
    : undefined;

  const stores = await getStoresList({ search, status });
  const locale = await getLocale();
  const t = await getTranslations("Platform.stores");
  const tPlatform = await getTranslations("Platform");
  const format = await getFormatter();

  const filtered = Boolean(search) || Boolean(status);

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={2}>{t("title")}</Title>
          <Text className={classes.muted}>{t("subtitle")}</Text>
        </div>
        <Button component="a" href={`/${locale}/platform/stores/new`}>
          {t("newStore")}
        </Button>
      </Group>

      <StoreFilters initialSearch={search} initialStatus={status ?? null} />

      {stores.length === 0 ? (
        <Text className={classes.muted}>
          {filtered ? t("filteredEmpty") : t("empty")}
        </Text>
      ) : (
        <>
          <Box visibleFrom="sm">
            <TableScrollContainer minWidth={880}>
              <Table highlightOnHover withRowBorders>
                <TableThead>
                  <TableTr>
                    <TableTh>{t("colName")}</TableTh>
                    <TableTh>{t("colOwner")}</TableTh>
                    <TableTh>{t("colPlan")}</TableTh>
                    <TableTh>{t("colStatus")}</TableTh>
                    <TableTh style={NUMERIC_CELL}>{t("colProducts")}</TableTh>
                    <TableTh style={NUMERIC_CELL}>{t("colOrders")}</TableTh>
                    <TableTh>{t("colCreated")}</TableTh>
                  </TableTr>
                </TableThead>
                <TableTbody>
                  {stores.map((store) => (
                    <TableTr key={store.id}>
                      <TableTd>
                        <Link
                          href={`/platform/stores/${store.id}`}
                          className={classes.rowLink}
                        >
                          {store.name}
                        </Link>
                        <Text size="xs" className={classes.muted}>
                          {store.slug}
                          {store.domain ? ` · ${store.domain}` : ""}
                        </Text>
                      </TableTd>
                      <TableTd>
                        {store.owner ? (
                          <Text size="sm">{store.owner.email}</Text>
                        ) : (
                          <Text size="sm" className={classes.muted}>
                            {t("noOwner")}
                          </Text>
                        )}
                      </TableTd>
                      <TableTd>
                        <Text size="sm" className={classes.muted}>
                          {tPlatform(`plan.${store.plan}`)}
                        </Text>
                      </TableTd>
                      <TableTd>
                        <StoreStatusLabel
                          status={store.status}
                          label={tPlatform(`status.${store.status}`)}
                        />
                      </TableTd>
                      <TableTd style={NUMERIC_CELL}>
                        {store.productCount}
                      </TableTd>
                      <TableTd style={NUMERIC_CELL}>{store.orderCount}</TableTd>
                      <TableTd>
                        <Text size="sm" className={classes.muted}>
                          {format.dateTime(store.createdAt, {
                            dateStyle: "medium",
                          })}
                        </Text>
                      </TableTd>
                    </TableTr>
                  ))}
                </TableTbody>
              </Table>
            </TableScrollContainer>
          </Box>

          <Box hiddenFrom="sm">
            <ul className={classes.mobileList}>
              {stores.map((store) => (
                <li key={store.id} className={classes.mobileRow}>
                  <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
                    <Link
                      href={`/platform/stores/${store.id}`}
                      className={classes.rowLink}
                    >
                      {store.name}
                    </Link>
                    <StoreStatusLabel
                      status={store.status}
                      label={tPlatform(`status.${store.status}`)}
                    />
                  </Group>
                  <Text size="xs" className={classes.muted}>
                    {store.slug}
                    {store.domain ? ` · ${store.domain}` : ""}
                  </Text>
                  <Text size="xs" className={classes.muted}>
                    {store.owner ? store.owner.email : t("noOwner")}
                  </Text>
                  <Text size="xs" className={classes.muted}>
                    {tPlatform(`plan.${store.plan}`)} ·{" "}
                    {t("metaProducts", { count: store.productCount })} ·{" "}
                    {t("metaOrders", { count: store.orderCount })}
                  </Text>
                </li>
              ))}
            </ul>
          </Box>
        </>
      )}
    </Stack>
  );
}
