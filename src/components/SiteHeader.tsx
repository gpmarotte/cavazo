import Link from "next/link";
import { Suspense } from "react";
import { Button, Container, Group, Text, ThemeIcon, Title } from "@mantine/core";
import { IconBottle } from "@tabler/icons-react";

import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";
import { CartButton } from "./cart/CartButton";

/**
 * Shared site header: logo, primary nav, theme toggle, and the session-aware
 * user menu. Used across the storefront pages.
 */
export function SiteHeader() {
  return (
    <header>
      <Container size="lg">
        <Group h={64} justify="space-between" align="center">
          <Group gap="sm">
            <ThemeIcon variant="filled" color="wine" size="lg" radius="md">
              <IconBottle size={18} />
            </ThemeIcon>
            <Title order={3}>Cavazo</Title>
          </Group>

          <Group gap="md">
            <Link href="/" style={{ textDecoration: "none" }}>
              <Text component="span" size="sm" fw={500} c="dimmed">
                Home
              </Text>
            </Link>
            <Link href="/catalog" style={{ textDecoration: "none" }}>
              <Text component="span" size="sm" fw={500} c="dimmed">
                Catalog
              </Text>
            </Link>
            <ThemeToggle />
            <CartButton />
            <Suspense
              fallback={
                <Button variant="default" radius="md" disabled>
                  Sign in
                </Button>
              }
            >
              <UserMenu />
            </Suspense>
          </Group>
        </Group>
      </Container>
    </header>
  );
}
