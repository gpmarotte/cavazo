import Link from "next/link";
import { Suspense } from "react";
import { Button, Container, Group, Text, ThemeIcon, Title } from "@mantine/core";
import { IconBottle } from "@tabler/icons-react";

import { AdminNavLink } from "./AdminNavLink";
import { MobileNav } from "./MobileNav";
import classes from "./SiteHeader.module.css";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";
import { CartButton } from "./cart/CartButton";

/**
 * Shared site header: logo, primary nav, theme toggle, and the session-aware
 * user menu. Rendered on every page by the root layout.
 */
export function SiteHeader() {
  return (
    <header>
      <Container size="lg">
        <div className={classes.header}>
          <Group gap="sm" wrap="nowrap">
            <ThemeIcon variant="filled" color="wine" size="lg" radius="md">
              <IconBottle size={18} />
            </ThemeIcon>
            <Title order={3}>Cavazo</Title>
          </Group>

          <Group gap="md" justify="center" visibleFrom="sm">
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
            <Suspense fallback={null}>
              <AdminNavLink />
            </Suspense>
          </Group>

          <Group gap="sm" justify="flex-end" wrap="nowrap">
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
            <MobileNav>
              <Button
                component="a"
                href="/"
                variant="subtle"
                radius="md"
                fullWidth
                justify="flex-start"
              >
                Home
              </Button>
              <Button
                component="a"
                href="/catalog"
                variant="subtle"
                radius="md"
                fullWidth
                justify="flex-start"
              >
                Catalog
              </Button>
              <Suspense fallback={null}>
                <AdminNavLink mobile />
              </Suspense>
            </MobileNav>
          </Group>
        </div>
      </Container>
    </header>
  );
}
