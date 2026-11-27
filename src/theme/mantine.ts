import { createTheme } from "@mantine/core";

/**
 * Cavazo theme.
 * Defines a wine/burgundy primary color and shared defaults.
 */
export const theme = createTheme({
  primaryColor: "wine",
  primaryShade: { light: 6, dark: 5 },
  defaultRadius: "md",
  colors: {
    wine: [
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
    ],
  },
});
