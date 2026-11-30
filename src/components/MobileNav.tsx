"use client";

import type { ReactNode } from "react";
import { Burger, Drawer, Stack } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";

interface MobileNavProps {
  children: ReactNode;
}

/** Mobile navigation drawer, controlled by a hamburger button. */
export function MobileNav({ children }: MobileNavProps) {
  const [opened, { toggle, close }] = useDisclosure(false);

  return (
    <>
      <Burger
        opened={opened}
        onClick={toggle}
        aria-label="Toggle navigation"
        aria-expanded={opened}
        aria-controls="mobile-navigation"
        hiddenFrom="sm"
      />
      <Drawer
        id="mobile-navigation"
        opened={opened}
        onClose={close}
        title="Menu"
        position="right"
        size="xs"
        hiddenFrom="sm"
      >
        <Stack
          component="nav"
          aria-label="Mobile navigation"
          gap="xs"
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) {
              close();
            }
          }}
        >
          {children}
        </Stack>
      </Drawer>
    </>
  );
}
