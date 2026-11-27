"use client";

import { ActionIcon, useComputedColorScheme, useMantineColorScheme } from "@mantine/core";
import { IconMoon, IconSun } from "@tabler/icons-react";

export function ThemeToggle() {
  const { setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme("light", { getInitialValueInEffect: true });

  const toggle = () => setColorScheme(computed === "light" ? "dark" : "light");

  return (
    <ActionIcon
      onClick={toggle}
      variant="default"
      size="lg"
      radius="md"
      aria-label="Toggle color scheme"
    >
      {computed === "light" ? <IconMoon size={18} stroke={1.5} /> : <IconSun size={18} stroke={1.5} />}
    </ActionIcon>
  );
}
