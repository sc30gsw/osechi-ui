import type { OsechiColorsTuple } from "@osechi/core";

export const themeColoursSection = "Theme colours";

export const themeColoursId = "paint-with-theme-colours";

export const themeColoursScope = "theme-colours-provider";

export const themeColoursHeading = {
  link: "Theme colours",
  href: `#${themeColoursId}`,
} as const;

export const themeColoursValues = {
  sunset: [
    "#fff1ee",
    "#ffe0da",
    "#ffc2b6",
    "#ffa08f",
    "#ff8f7c",
    "#fd8673",
    "#fa8072",
    "#d9604f",
    "#b4493a",
    "#8c3527",
  ],
  white: "#fffaf0",
  black: "#1a1a2e",
  accent: { name: "accent", light: "teal", dark: "grape" },
  otherAccent: { name: "accent", light: "orange", dark: "violet" },
  action: { name: "action", light: "accent", dark: "accent" },
} as const satisfies {
  sunset: OsechiColorsTuple;
  white: string;
  black: string;
  accent: { name: string; light: string; dark: string };
  otherAccent: { name: string; light: string; dark: string };
  action: { name: string; light: string; dark: string };
};

export const themeColoursSamples = {
  palette: "sunset",
  shade: "sunset.3",
  virtual: "accent",
  layered: "action",
  library: "blue",
} as const;

export const themeColoursNames = {
  autoContrast: "Turn the theme's autoContrast off",
  otherAccent: "Give accent other palettes",
  paint: (color: string) => `Paint ${color}`,
  themeColor: (color: string) => `getThemeColor of ${color}`,
  contrastColor: (color: string) => `getContrastColor of ${color}`,
  island: (scheme: string) => `The ${scheme} scheme`,
  accentIn: (scheme: string) => `Accent in the ${scheme} scheme`,
  actionIn: (scheme: string) => `Action, over accent, in the ${scheme} scheme`,
  actionShadeIn: (scheme: string) => `Action 3 in the ${scheme} scheme`,
  paletteIn: (scheme: string) => `Its palette in the ${scheme} scheme`,
};

declare module "@osechi/core" {
  interface OsechiPalettes {
    sunset: true;
    accent: true;
    action: true;
  }
}
