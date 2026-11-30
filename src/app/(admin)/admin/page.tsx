import { Button, Card, Group, SimpleGrid, Stack, Text, Title } from "@mantine/core";

import { getAdminProducts } from "@/lib/admin";
import { requireRole } from "@/lib/roles";

export const metadata = {
  title: "Dashboard — Cavazo Admin",
};

// Reads the session at render time, so it can't be prerendered into the static
// shell. Opt out of instant-navigation validation for this segment.
export const instant = false;

export default async function AdminDashboardPage() {
  const session = await requireRole("ADMIN");
  const products = await getAdminProducts();
  const active = products.filter((product) => product.isPublished).length;

  return (
    <Stack gap="lg" py="lg">
      <div>
        <Title order={1}>Dashboard</Title>
        <Text c="dimmed">
          Signed in as{" "}
          <Text component="span" inherit fw={600}>
            {session.email}
          </Text>
          .
        </Text>
      </div>

      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <Card withBorder padding="lg">
          <Text size="sm" c="dimmed">
            Total products
          </Text>
          <Text fw={700} size="xl">
            {products.length}
          </Text>
        </Card>
        <Card withBorder padding="lg">
          <Text size="sm" c="dimmed">
            Active
          </Text>
          <Text fw={700} size="xl">
            {active}
          </Text>
        </Card>
        <Card withBorder padding="lg">
          <Text size="sm" c="dimmed">
            Inactive
          </Text>
          <Text fw={700} size="xl">
            {products.length - active}
          </Text>
        </Card>
      </SimpleGrid>

      <Group>
        <Button component="a" href="/admin/products" radius="md">
          Manage products
        </Button>
        <Button
          component="a"
          href="/admin/categories"
          variant="default"
          radius="md"
        >
          Manage categories
        </Button>
        <Button
          component="a"
          href="/admin/products/new"
          variant="default"
          radius="md"
        >
          New product
        </Button>
      </Group>
    </Stack>
  );
}
