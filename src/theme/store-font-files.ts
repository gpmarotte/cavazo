import {
  Inter,
  Merriweather,
  Montserrat,
  Noto_Serif,
  Roboto,
  Roboto_Slab,
} from "next/font/google";

/**
 * Google fonts selectable per store. Each font exposes a CSS variable on
 * `<html>`; the store theme references it (see `STORE_FONT_VARIABLES` in
 * `store-fonts.ts`), so only the chosen font is downloaded by the browser.
 * Next.js requires each loader to be a module-scope const with literal
 * options, so the variable names are written out here.
 */
const inter = Inter({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-inter",
  display: "swap",
  preload: false,
});

const roboto = Roboto({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-roboto",
  display: "swap",
  preload: false,
});

const robotoSlab = Roboto_Slab({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-roboto-slab",
  display: "swap",
  preload: false,
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-montserrat",
  display: "swap",
  preload: false,
});

const merriweather = Merriweather({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-merriweather",
  display: "swap",
  preload: false,
});

const notoSerif = Noto_Serif({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-noto-serif",
  display: "swap",
  preload: false,
});

/** Class names that define every store font variable; apply to `<html>`. */
export const storeFontClassNames = [
  inter,
  roboto,
  robotoSlab,
  montserrat,
  merriweather,
  notoSerif,
]
  .map((font) => font.variable)
  .join(" ");
