import { Badge, Container, Stack, Text, Title } from "@mantine/core";

import { requireRole } from "@/lib/roles";

export const metadata = {
  title: "Admin — Cavazo",
};

// This page reads the session at render time, so it can't be prerendered into
// the static shell. Opt out of instant-navigation validation for this segment.
export const instant = false;

/**
 * Admin area landing page. Real inventory/order/user management arrives in
 * later milestones; this placeholder proves out the role guard + Proxy.
 */
export default async function AdminPage() {
  const session = await requireRole("ADMIN");

  return (
    <Container size="lg" py={80}>
      <Stack gap="md">
        <Title order={1}>Admin</Title>
        <Text c="dimmed">
          Signed in as{" "}
          <Text component="span" inherit fw={600}>
            {session.email}
          </Text>
          .
        </Text>
        <div>
          <Badge color="wine" variant="light">
            {session.role}
          </Badge>
        </div>
        <Text size="sm" c="dimmed">
          Inventory, orders, and user management will live here.
        </Text>
      </Stack>
    </Container>
  );
}
