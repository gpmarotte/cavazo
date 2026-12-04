import {
  Badge,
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
import type { StoreStatus } from "@/generated/prisma/enums";
import { Link } from "@/i18n/navigation";
import { getStoresList } from "@/lib/platform";

const STATUSES: StoreStatus[] = ["TRIAL", "ACTIVE", "PAST_DUE", "SUSPENDED"];

const STATUS_COLORS: Record<StoreStatus, string> = {
  ACTIVE: "green",
  TRIAL: "blue",
  PAST_DUE: "orange",
  SUSPENDED: "red",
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
          <Text c="dimmed">{t("subtitle")}</Text>
        </div>
        <Button component="a" href={`/${locale}/platform/stores/new`}>
          {t("newStore")}
        </Button>
      </Group>

      <StoreFilters initialSearch={search} initialStatus={status ?? null} />

      {stores.length === 0 ? (
        <Text c="dimmed">{filtered ? t("filteredEmpty") : t("empty")}</Text>
      ) : (
        <TableScrollContainer minWidth={880}>
          <Table striped highlightOnHover>
            <TableThead>
              <TableTr>
                <TableTh>{t("colName")}</TableTh>
                <TableTh>{t("colOwner")}</TableTh>
                <TableTh>{t("colPlan")}</TableTh>
                <TableTh>{t("colStatus")}</TableTh>
                <TableTh>{t("colProducts")}</TableTh>
                <TableTh>{t("colOrders")}</TableTh>
                <TableTh>{t("colCreated")}</TableTh>
              </TableTr>
            </TableThead>
            <TableTbody>
              {stores.map((store) => (
                <TableTr key={store.id}>
                  <TableTd>
                    <Link href={`/platform/stores/${store.id}`}>
                      {store.name}
                    </Link>
                    <Text size="xs" c="dimmed">
                      {store.slug}
                      {store.domain ? ` · ${store.domain}` : ""}
                    </Text>
                  </TableTd>
                  <TableTd>
                    {store.owner ? (
                      <Text size="sm">{store.owner.email}</Text>
                    ) : (
                      <Text size="sm" c="dimmed">
                        {t("noOwner")}
                      </Text>
                    )}
                  </TableTd>
                  <TableTd>
                    <Badge variant="light" tt="none">
                      {tPlatform(`plan.${store.plan}`)}
                    </Badge>
                  </TableTd>
                  <TableTd>
                    <Badge
                      color={STATUS_COLORS[store.status]}
                      variant="light"
                      tt="none"
                    >
                      {tPlatform(`status.${store.status}`)}
                    </Badge>
                  </TableTd>
                  <TableTd>{store.productCount}</TableTd>
                  <TableTd>{store.orderCount}</TableTd>
                  <TableTd>
                    {format.dateTime(store.createdAt, { dateStyle: "medium" })}
                  </TableTd>
                </TableTr>
              ))}
            </TableTbody>
          </Table>
        </TableScrollContainer>
      )}
    </Stack>
  );
}
