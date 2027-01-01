import type { OsechiColorsTuple } from "@osechi/core";

export const themeColoursSection = "Theme colours";

export const themeColoursId = "paint-with-theme-colours";

export const themeColoursScope = "theme-colours-provider";

export const themeColoursInnerScope = "theme-colours-inner-provider";

export const themeColoursHeading = {
  link: "Theme colours",
  href: `#${themeColoursId}`,
} as const;

type VirtualColorInput = { name: string; light: string; dark: string };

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
  link: { name: "link", light: "accent", dark: "accent" },
  action: { name: "action", light: "link", dark: "link" },
  otherAccent: { name: "accent", light: "orange", dark: "violet" },
  swappedTeal: { name: "teal", light: "grape", dark: "grape" },
  swappedGrape: { name: "grape", light: "teal", dark: "teal" },
} as const satisfies {
  sunset: OsechiColorsTuple;
  white: string;
  black: string;
  accent: VirtualColorInput;
  link: VirtualColorInput;
  action: VirtualColorInput;
  otherAccent: VirtualColorInput;
  swappedTeal: VirtualColorInput;
  swappedGrape: VirtualColorInput;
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
  swap: "Put teal and grape in each other's place",
  paint: (color: string) => `Paint ${color}`,
  themeColor: (color: string) => `getThemeColor of ${color}`,
  contrastColor: (color: string) => `getContrastColor of ${color}`,
  island: (scheme: string) => `The ${scheme} scheme`,
  accentInside: "Accent in the inner theme",
  actionInside: "Action, two layers over accent, in the inner theme",
  accentIn: (scheme: string) => `Accent in the ${scheme} scheme`,
  actionIn: (scheme: string) => `Action, two layers over accent, in the ${scheme} scheme`,
  paletteIn: (scheme: string) => `Its palette in the ${scheme} scheme`,
};

declare module "@osechi/core" {
  interface OsechiPalettes {
    sunset: true;
    accent: true;
    link: true;
    action: true;
  }
}
