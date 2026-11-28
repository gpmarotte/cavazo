import { Container, Group, Text, ThemeIcon, Title } from "@mantine/core";
import { IconBottle } from "@tabler/icons-react";

import { AdminNav } from "@/components/admin/AdminNav";

export const metadata = {
  title: "Admin — Cavazo",
};

/**
 * Admin area shell: header + navigation. Individual pages perform their own
 * `requireRole("ADMIN")` guard close to the data; this layout stays
 * presentational so it can remain part of the static shell.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Container size="lg" py="md">
      <Group h={56} justify="space-between" align="center">
        <Group gap="sm">
          <ThemeIcon variant="filled" color="wine" size="lg" radius="md">
            <IconBottle size={18} />
          </ThemeIcon>
          <Title order={3}>Cavazo</Title>
          <Text c="dimmed" size="sm" mt={2}>
            Admin
          </Text>
        </Group>
      </Group>

      <AdminNav />

      <main>{children}</main>
    </Container>
  );
}
