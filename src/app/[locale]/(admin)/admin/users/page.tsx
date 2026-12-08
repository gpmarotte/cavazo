import {
  Badge,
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
  Tooltip,
} from "@mantine/core";
import { IconPencil, IconPlus } from "@tabler/icons-react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { DeleteUserButton } from "@/components/admin/DeleteUserButton";
import { UserRoleControl } from "@/components/admin/UserRoleControl";
import adminClasses from "@/components/admin/admin.module.css";
import type { Role } from "@/generated/prisma/enums";
import { Link } from "@/i18n/navigation";
import { requireRole } from "@/lib/roles";
import { getAdminUsers } from "@/lib/users";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/users">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminUsers") };
}

// Reads the session at render time — see the dashboard page for why.
export const instant = false;

export default async function AdminUsersPage() {
  const me = await requireRole("STORE_ADMIN");
  const locale = await getLocale();
  const t = await getTranslations("AdminUsers");
  const format = await getFormatter();
  const users = await getAdminUsers();

  const adminCount = users.filter((user) => user.role === "STORE_ADMIN").length;
  const roleLabel = (role: Role) =>
    t(role === "STORE_ADMIN" ? "roleAdmin" : "roleCustomer");

  return (
    <Stack gap="lg" py="lg">
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="md">
        <div>
          <Title order={1}>{t("title")}</Title>
          <Text className={adminClasses.muted}>{t("subtitle")}</Text>
          {users.length > 0 ? (
            <Text size="sm" className={adminClasses.muted} mt={4}>
              {t("summary", { users: users.length, admins: adminCount })}
            </Text>
          ) : null}
        </div>
        <Button
          component="a"
          href={`/${locale}/admin/users/new`}
          radius="md"
          leftSection={<IconPlus size={16} />}
        >
          {t("newUser")}
        </Button>
      </Group>

      {users.length === 0 ? (
        <Text className={adminClasses.muted}>{t("empty")}</Text>
      ) : (
        <>
          <Box visibleFrom="sm">
            <TableScrollContainer minWidth={760}>
              <Table striped highlightOnHover>
                <TableThead>
                  <TableTr>
                    <TableTh>{t("colUser")}</TableTh>
                    <TableTh>{t("colRole")}</TableTh>
                    <TableTh>{t("colVerified")}</TableTh>
                    <TableTh>{t("colOrders")}</TableTh>
                    <TableTh>{t("colJoined")}</TableTh>
                    <TableTh>{t("colActions")}</TableTh>
                  </TableTr>
                </TableThead>
                <TableTbody>
                  {users.map((user) => {
                    const isSelf = user.id === me?.id;
                    const canDelete = !isSelf && user.orderCount === 0;

                    return (
                      <TableTr key={user.id}>
                        <TableTd>
                          <Link
                            href={`/admin/users/${user.id}`}
                            className={adminClasses.rowLink}
                          >
                            {user.name ?? t("noName")}
                          </Link>
                          <Text size="sm" className={adminClasses.muted}>
                            {user.email}
                            {isSelf ? ` · ${t("you")}` : ""}
                          </Text>
                        </TableTd>
                        <TableTd>
                          {isSelf ? (
                            <Badge color="wine" variant="light" tt="none">
                              {roleLabel(user.role)}
                            </Badge>
                          ) : (
                            <UserRoleControl
                              userId={user.id}
                              email={user.email}
                              currentRole={user.role}
                            />
                          )}
                        </TableTd>
                        <TableTd>
                          <Badge
                            color={user.emailVerifiedAt ? "green" : "gray"}
                            variant="light"
                            tt="none"
                          >
                            {user.emailVerifiedAt
                              ? t("verified")
                              : t("unverified")}
                          </Badge>
                        </TableTd>
                        <TableTd>{user.orderCount}</TableTd>
                        <TableTd>
                          {format.dateTime(user.createdAt, {
                            dateStyle: "medium",
                          })}
                        </TableTd>
                        <TableTd>
                          <Group gap="xs" justify="flex-end" wrap="nowrap">
                            <Button
                              component="a"
                              href={`/${locale}/admin/users/${user.id}`}
                              variant="subtle"
                              size="xs"
                              leftSection={<IconPencil size={14} />}
                            >
                              {t("edit")}
                            </Button>
                            {canDelete ? (
                              <DeleteUserButton
                                userId={user.id}
                                email={user.email}
                              />
                            ) : (
                              <Tooltip
                                label={
                                  isSelf
                                    ? t("deleteBlockedSelf")
                                    : t("deleteBlockedOrders")
                                }
                              >
                                <Text
                                  component="span"
                                  size="sm"
                                  className={adminClasses.muted}
                                  aria-label={
                                    isSelf
                                      ? t("deleteBlockedSelf")
                                      : t("deleteBlockedOrders")
                                  }
                                  tabIndex={0}
                                >
                                  —
                                </Text>
                              </Tooltip>
                            )}
                          </Group>
                        </TableTd>
                      </TableTr>
                    );
                  })}
                </TableTbody>
              </Table>
            </TableScrollContainer>
          </Box>

          <Stack
            component="ul"
            gap={0}
            className={adminClasses.mobileList}
            hiddenFrom="sm"
          >
            {users.map((user) => {
              const isSelf = user.id === me?.id;
              const canDelete = !isSelf && user.orderCount === 0;

              return (
                <Box component="li" key={user.id} className={adminClasses.mobileRow}>
                  <Group justify="space-between" align="flex-start" wrap="nowrap">
                    <div style={{ minWidth: 0 }}>
                      <Link
                        href={`/admin/users/${user.id}`}
                        className={adminClasses.rowLink}
                      >
                        {user.name ?? t("noName")}
                      </Link>
                      <Text size="sm" className={adminClasses.muted} truncate>
                        {user.email}
                        {isSelf ? ` · ${t("you")}` : ""}
                      </Text>
                    </div>
                    <Badge
                      color={user.emailVerifiedAt ? "green" : "gray"}
                      variant="light"
                      tt="none"
                    >
                      {user.emailVerifiedAt ? t("verified") : t("unverified")}
                    </Badge>
                  </Group>

                  <Group justify="space-between" align="center" mt={8}>
                    <Text size="sm" className={adminClasses.muted}>
                      {format.dateTime(user.createdAt, {
                        dateStyle: "medium",
                      })}{" "}
                      · {t("ordersShort", { count: user.orderCount })}
                    </Text>
                    {isSelf ? (
                      <Badge color="wine" variant="light" tt="none">
                        {roleLabel(user.role)}
                      </Badge>
                    ) : (
                      <UserRoleControl
                        userId={user.id}
                        email={user.email}
                        currentRole={user.role}
                      />
                    )}
                  </Group>

                  <Group justify="flex-end" align="center" mt={4} gap={4} wrap="nowrap">
                    <Button
                      component="a"
                      href={`/${locale}/admin/users/${user.id}`}
                      variant="subtle"
                      size="sm"
                      leftSection={<IconPencil size={14} />}
                    >
                      {t("edit")}
                    </Button>
                    {canDelete ? (
                      <DeleteUserButton
                        userId={user.id}
                        email={user.email}
                        size="sm"
                      />
                    ) : null}
                  </Group>
                </Box>
              );
            })}
          </Stack>
        </>
      )}
    </Stack>
  );
}
