"use client";

import type { ReactNode } from "react";
import { Burger, Drawer, Stack } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useTranslations } from "next-intl";

interface MobileNavProps {
  children: ReactNode;
}

/** Mobile navigation drawer, controlled by a hamburger button. */
export function MobileNav({ children }: MobileNavProps) {
  const t = useTranslations("Header");
  const [opened, { toggle, close }] = useDisclosure(false);

  return (
    <>
      <Burger
        opened={opened}
        onClick={toggle}
        aria-label={t("toggleNavigation")}
        aria-expanded={opened}
        aria-controls="mobile-navigation"
        hiddenFrom="sm"
      />
      <Drawer
        id="mobile-navigation"
        opened={opened}
        onClose={close}
        title={t("menu")}
        position="right"
        size="xs"
        hiddenFrom="sm"
      >
        <Stack
          component="nav"
          aria-label={t("mobileNavigation")}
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
