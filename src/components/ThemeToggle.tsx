"use client";

import { ActionIcon, Box, useComputedColorScheme, useMantineColorScheme } from "@mantine/core";
import { IconMoon, IconSun } from "@tabler/icons-react";
import { useTranslations } from "next-intl";

export function ThemeToggle() {
  const t = useTranslations("Header");
  const { setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme("light", { getInitialValueInEffect: true });

  const toggle = () => setColorScheme(computed === "light" ? "dark" : "light");

  return (
    <ActionIcon
      onClick={toggle}
      variant="default"
      size="lg"
      radius="md"
      aria-label={t("toggleColorScheme")}
    >
      {/*
        Render both icons and hide one with CSS (via Mantine's `lightHidden` /
        `darkHidden`), keyed off the `data-mantine-color-scheme` attribute that
        `ColorSchemeScript` sets before hydration. This keeps the server and
        client HTML identical — conditionally rendering an icon from
        `useComputedColorScheme` causes a hydration mismatch because the client
        reads the persisted scheme from localStorage while the server always
        falls back to `light`.
      */}
      <Box component="span" darkHidden>
        <IconMoon size={18} stroke={1.5} />
      </Box>
      <Box component="span" lightHidden>
        <IconSun size={18} stroke={1.5} />
      </Box>
    </ActionIcon>
  );
}
