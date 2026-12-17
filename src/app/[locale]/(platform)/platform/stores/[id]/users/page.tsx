import { notFound } from "next/navigation";
import {
  Box,
  Group,
  Paper,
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
import { getFormatter, getTranslations } from "next-intl/server";

import { ResetStoreUserPasswordButton } from "@/components/platform/ResetStoreUserPasswordButton";
import classes from "@/components/platform/platform.module.css";
import { Link } from "@/i18n/navigation";
import { getStoreUsers } from "@/lib/platform";

// Reads request-scoped session + tenant data.
export const instant = false;

export async function generateMetadata(
  props: PageProps<"/[locale]/platform/stores/[id]/users">
) {
  const { id, locale } = await props.params;
  const data = await getStoreUsers(id);
  const t = await getTranslations({ locale, namespace: "Platform.users" });
  return {
    title: data ? t("metaTitle", { name: data.store.name }) : undefined,
  };
}

export default async function PlatformStoreUsersPage(
  props: PageProps<"/[locale]/platform/stores/[id]/users">
) {
  const { id } = await props.params;
  const data = await getStoreUsers(id);

  if (!data) {
    notFound();
  }

  const t = await getTranslations("Platform.users");
  const format = await getFormatter();

  return (
    <Stack gap="lg">
      <nav aria-label={t("breadcrumbLabel")}>
        <Group gap={6} align="center" wrap="wrap">
          <Link href="/platform/stores" style={{ textDecoration: "none" }}>
            <Text component="span" size="sm" className={classes.muted}>
              {t("stores")}
            </Text>
          </Link>
          <Text component="span" size="sm" className={classes.muted} aria-hidden>
            /
          </Text>
          <Link
            href={`/platform/stores/${data.store.id}`}
            style={{ textDecoration: "none" }}
          >
            <Text component="span" size="sm" className={classes.muted}>
              {data.store.name}
            </Text>
          </Link>
          <Text component="span" size="sm" className={classes.muted} aria-hidden>
            /
          </Text>
          <Text component="span" size="sm" fw={600} aria-current="page">
            {t("title")}
          </Text>
        </Group>
      </nav>

      <div>
        <Title order={2}>{t("title")}</Title>
        <Text className={classes.muted}>
          {t("subtitle", { name: data.store.name })}
        </Text>
      </div>

      <Paper className={classes.card} radius="md" p="lg">
        {data.users.length === 0 ? (
          <Text className={classes.muted}>{t("empty")}</Text>
        ) : (
          <>
            <Box visibleFrom="sm">
              <TableScrollContainer minWidth={680}>
                <Table highlightOnHover withRowBorders>
                  <TableThead>
                    <TableTr>
                      <TableTh>{t("colName")}</TableTh>
                      <TableTh>{t("colEmail")}</TableTh>
                      <TableTh>{t("colRole")}</TableTh>
                      <TableTh>{t("colJoined")}</TableTh>
                      <TableTh>{t("colActions")}</TableTh>
                    </TableTr>
                  </TableThead>
                  <TableTbody>
                    {data.users.map((user) => (
                      <TableTr key={user.id}>
                        <TableTd>{user.name ?? "—"}</TableTd>
                        <TableTd>
                          <Text size="sm">{user.email}</Text>
                        </TableTd>
                        <TableTd>
                          <Text size="sm" className={classes.muted}>
                            {t(`role.${user.role}`)}
                          </Text>
                        </TableTd>
                        <TableTd>
                          <Text size="sm" className={classes.muted}>
                            {format.dateTime(user.createdAt, {
                              dateStyle: "medium",
                            })}
                          </Text>
                        </TableTd>
                        <TableTd>
                          <ResetStoreUserPasswordButton
                            storeId={data.store.id}
                            userId={user.id}
                            email={user.email}
                            ariaLabel={t("resetPasswordFor", {
                              email: user.email,
                            })}
                          />
                        </TableTd>
                      </TableTr>
                    ))}
                  </TableTbody>
                </Table>
              </TableScrollContainer>
            </Box>

            <Box hiddenFrom="sm">
              <ul className={classes.mobileList}>
                {data.users.map((user) => (
                  <li key={user.id} className={classes.mobileRow}>
                    <Text fw={600}>{user.name ?? "—"}</Text>
                    <Text size="sm">{user.email}</Text>
                    <Text size="xs" className={classes.muted}>
                      {t(`role.${user.role}`)} ·{" "}
                      {format.dateTime(user.createdAt, {
                        dateStyle: "medium",
                      })}
                    </Text>
                    <ResetStoreUserPasswordButton
                      storeId={data.store.id}
                      userId={user.id}
                      email={user.email}
                      size="sm"
                      fullWidth
                      ariaLabel={t("resetPasswordFor", {
                        email: user.email,
                      })}
                    />
                  </li>
                ))}
              </ul>
            </Box>
          </>
        )}
      </Paper>
    </Stack>
  );
}
