import { createTheme, type MantineColorsTuple } from "@mantine/core";

import { normalizeStoreFont, storeFontFamily } from "./store-fonts";

/**
 * Cavazo theme.
 *
 * The `wine` palette is the app's primary color and is referenced throughout
 * the UI (`color="wine"`, `var(--mantine-color-wine-*)`). `getStoreTheme`
 * replaces that palette with one generated from the store's chosen brand color,
 * so per-store branding applies everywhere without touching component code.
 */

const DEFAULT_WINE: MantineColorsTuple = [
  "#fdf2f4",
  "#f6d9de",
  "#efb3bc",
  "#e58a97",
  "#d96a7b",
  "#c14d60",
  "#9e3447",
  "#7d2838",
  "#5c1e2a",
  "#3d141c",
];

const BASE = {
  primaryColor: "wine",
  primaryShade: { light: 6, dark: 5 },
  defaultRadius: "md",
} as const;

export const DEFAULT_PRIMARY_COLOR = "#9e3447";

/** The unbranded fallback theme. */
export const theme = createTheme({
  ...BASE,
  colors: { wine: DEFAULT_WINE },
});

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Normalizes `#abc123` / `abc123` to `#abc123`, or returns null. */
export function normalizeHexColor(
  value: string | null | undefined
): string | null {
  if (!value) {
    return null;
  }
  const match = /^#?([0-9a-fA-F]{6})$/.exec(value.trim());
  return match ? `#${match[1].toLowerCase()}` : null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const value = parseInt(hex.slice(1), 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function rgbToHsl(r: number, g: number, b: number): {
  h: number;
  s: number;
  l: number;
} {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l: l * 100 };
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  switch (max) {
    case rn:
      h = (gn - bn) / d + (gn < bn ? 6 : 0);
      break;
    case gn:
      h = (bn - rn) / d + 2;
      break;
    default:
      h = (rn - gn) / d + 4;
  }

  return { h: h * 60, s: s * 100, l: l * 100 };
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const [r1, g1, b1] =
    hp < 1
      ? [c, x, 0]
      : hp < 2
        ? [x, c, 0]
        : hp < 3
          ? [0, c, x]
          : hp < 4
            ? [0, x, c]
            : hp < 5
              ? [x, 0, c]
              : [c, 0, x];
  const m = ln - c / 2;
  const toHex = (value: number) =>
    Math.round((value + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

/**
 * Builds a 10-shade Mantine palette from a single brand color. Index 0 is the
 * lightest and index 9 the darkest; shade 6 (light-mode primary) lands near the
 * input's tone.
 */
export function buildPalette(hex: string): MantineColorsTuple {
  const { r, g, b } = hexToRgb(hex);
  const { h, s } = rgbToHsl(r, g, b);
  const saturation = clamp(s, 22, 82);
  const ramp = [95, 90, 82, 72, 62, 52, 44, 35, 27, 19];

  return ramp.map((lightness) =>
    hslToHex(
      h,
      lightness > 85 ? saturation * 0.75 : lightness < 25 ? saturation * 0.9 : saturation,
      lightness
    )
  ) as unknown as MantineColorsTuple;
}

/**
 * Returns the theme for a store. Without a custom color or font it returns the
 * shared default theme (no extra work).
 */
export function getStoreTheme(
  settings: { primaryColor?: string | null; fontFamily?: string | null } | null
) {
  const primary = normalizeHexColor(settings?.primaryColor);
  const font = normalizeStoreFont(settings?.fontFamily);
  if (!primary && !font) {
    return theme;
  }

  const fontFamily = font ? storeFontFamily(font) : undefined;

  return createTheme({
    ...BASE,
    ...(fontFamily ? { fontFamily, headings: { fontFamily } } : {}),
    colors: { wine: primary ? buildPalette(primary) : DEFAULT_WINE },
  });
}
