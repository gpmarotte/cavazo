"use client";

import { useState } from "react";
import {
  ColorPicker,
  ColorSwatch,
  DEFAULT_THEME,
  Popover,
  SimpleGrid,
} from "@mantine/core";
import { IconCheck, IconColorPicker } from "@tabler/icons-react";

const PRESET_NAMES = [
  "gray",
  "red",
  "pink",
  "grape",
  "violet",
  "indigo",
  "blue",
  "cyan",
  "teal",
  "green",
  "lime",
  "yellow",
  "orange",
] as const;

/** Store palette presets: wine (the app default) followed by Mantine's shade 6. */
export const COLOR_PRESETS: string[] = [
  "#9e3447",
  ...PRESET_NAMES.map((name) => DEFAULT_THEME.colors[name][6]),
];

export function ColorSwatchPicker({
  value,
  onChange,
  customLabel,
}: {
  value: string;
  onChange: (color: string) => void;
  customLabel: string;
}) {
  const [pickerOpened, setPickerOpened] = useState(false);
  const selected = value.toLowerCase();
  const isCustom = !COLOR_PRESETS.includes(selected);

  return (
    <SimpleGrid cols={{ base: 6, sm: 8 }} spacing="xs" verticalSpacing="xs">
      {COLOR_PRESETS.map((color) => {
        const isSelected = selected === color;
        return (
          <ColorSwatch
            key={color}
            component="button"
            type="button"
            color={color}
            size={36}
            radius="sm"
            aria-label={color}
            aria-pressed={isSelected}
            onClick={() => onChange(color)}
            style={{ cursor: "pointer" }}
          >
            {isSelected ? <IconCheck size={16} color="white" /> : null}
          </ColorSwatch>
        );
      })}

      <Popover
        opened={pickerOpened}
        onChange={setPickerOpened}
        position="bottom-start"
        withArrow
        shadow="md"
      >
        <Popover.Target>
          <ColorSwatch
            component="button"
            type="button"
            color={isCustom ? value : "var(--mantine-color-body)"}
            size={36}
            radius="sm"
            aria-label={customLabel}
            aria-pressed={isCustom}
            onClick={() => setPickerOpened((opened) => !opened)}
            style={{ cursor: "pointer" }}
          >
            {isCustom ? (
              <IconCheck size={16} color="white" />
            ) : (
              <IconColorPicker size={18} />
            )}
          </ColorSwatch>
        </Popover.Target>
        <Popover.Dropdown>
          <ColorPicker
            format="hex"
            value={value}
            onChange={onChange}
            withPicker
          />
        </Popover.Dropdown>
      </Popover>
    </SimpleGrid>
  );
}
