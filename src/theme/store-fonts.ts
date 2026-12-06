/**
 * Store font options. Shared by the branding form (client) and the theme
 * builder (server). The Google font files themselves are loaded in
 * `store-font-files.ts`, which exposes one CSS variable per font.
 */

export const STORE_FONT_KEYS = [
  "inter",
  "roboto",
  "roboto-slab",
  "montserrat",
  "merriweather",
  "noto-serif",
  "marcellus",
  "cinzel",
  "literata",
  "arvo",
  "bree-serif",
] as const;

export type StoreFontKey = (typeof STORE_FONT_KEYS)[number];

/** Form value for "use the platform's default font". Stored as `null`. */
export const SYSTEM_FONT = "system";

export const STORE_FONT_LABELS: Record<StoreFontKey, string> = {
  inter: "Inter",
  roboto: "Roboto",
  "roboto-slab": "Roboto Slab",
  montserrat: "Montserrat",
  merriweather: "Merriweather",
  "noto-serif": "Noto Serif",
  marcellus: "Marcellus",
  cinzel: "Cinzel",
  literata: "Literata",
  arvo: "Arvo",
  "bree-serif": "Bree Serif",
};

/** CSS variable set by `store-font-files.ts` for each font. */
export const STORE_FONT_VARIABLES = {
  inter: "--font-inter",
  roboto: "--font-roboto",
  "roboto-slab": "--font-roboto-slab",
  montserrat: "--font-montserrat",
  merriweather: "--font-merriweather",
  "noto-serif": "--font-noto-serif",
  marcellus: "--font-marcellus",
  cinzel: "--font-cinzel",
  literata: "--font-literata",
  arvo: "--font-arvo",
  "bree-serif": "--font-bree-serif",
} as const;

export function isStoreFontKey(value: string): value is StoreFontKey {
  return (STORE_FONT_KEYS as readonly string[]).includes(value);
}

/** Returns the font key, or `null` for system default / unknown values. */
export function normalizeStoreFont(
  value: string | null | undefined
): StoreFontKey | null {
  return value && isStoreFontKey(value) ? value : null;
}

/** CSS font-family for a store font, falling back to generic sans-serif. */
export function storeFontFamily(font: StoreFontKey): string {
  return `var(${STORE_FONT_VARIABLES[font]}), sans-serif`;
}
