import { Button, Card, Group, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { getLocale, getTranslations } from "next-intl/server";

import { getAdminProducts } from "@/lib/admin";
import { requireRole } from "@/lib/roles";

export async function generateMetadata({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("adminDashboard") };
}

// Reads the session at render time, so it can't be prerendered into the static
// shell. Opt out of instant-navigation validation for this segment.
export const instant = false;

export default async function AdminDashboardPage() {
  const session = await requireRole("ADMIN");
  const products = await getAdminProducts();
  const locale = await getLocale();
  const t = await getTranslations("AdminDashboard");
  const active = products.filter((product) => product.isPublished).length;

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>{t("title")}</Title>
        <Text c="dimmed">
          {t.rich("signedInAs", {
            email: session.email,
            strong: (chunks) => (
              <Text component="span" inherit fw={600}>
                {chunks}
              </Text>
            ),
          })}
        </Text>
      </div>

      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <Card withBorder padding="lg">
          <Text size="sm" c="dimmed">
            {t("totalProducts")}
          </Text>
          <Text fw={700} size="xl">
            {products.length}
          </Text>
        </Card>
        <Card withBorder padding="lg">
          <Text size="sm" c="dimmed">
            {t("active")}
          </Text>
          <Text fw={700} size="xl">
            {active}
          </Text>
        </Card>
        <Card withBorder padding="lg">
          <Text size="sm" c="dimmed">
            {t("inactive")}
          </Text>
          <Text fw={700} size="xl">
            {products.length - active}
          </Text>
        </Card>
      </SimpleGrid>

      <Group>
        <Button component="a" href={`/${locale}/admin/products`} radius="md">
          {t("manageProducts")}
        </Button>
        <Button
          component="a"
          href={`/${locale}/admin/categories`}
          variant="default"
          radius="md"
        >
          {t("manageCategories")}
        </Button>
        <Button
          component="a"
          href={`/${locale}/admin/products/new`}
          variant="default"
          radius="md"
        >
          {t("newProduct")}
        </Button>
      </Group>
    </Stack>
  );
}
