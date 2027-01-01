export const themeSurfacesId = "surfaces-of-a-theme";

export const themeSurfacesScope = "theme-surfaces-scope";

export const themeSurfacesSchemes = ["light", "dark"] as const;

export const themeSurfacesGiven = {
  light: {
    page: "#fff3dc",
    panel: "#fffaf0",
    panel2: "#ffffff",
    sunken: "#f3dfb8",
    muted: "#ffd9a8",
    input: "#e6f5ea",
  },
  dark: {
    page: "#1b1410",
    panel: "#2b211a",
    panel2: "#4a3a2e",
    sunken: "#120d0a",
    muted: "#523018",
    input: "#17301f",
  },
} as const;

export const themeSurfacesTokens = {
  "--osechi-color-track": "#b9a7ff",
  "--osechi-color-success": "#e64980",
} as const;

export const themeSurfacesSwitches = {
  surfaces: "Surfaces of the app",
  tokens: "Track and success colours of the app",
} as const;

export const themeSurfacesNames = {
  title: "Black beans",
  dish: "Dish",
  success: "This dish is free",
  progress: "Cooked",
  pill: "Sweet",
  code: "kuromame",
  soak: "Soak overnight",
  notify: "Tell me when it is done",
  recipe: "Method",
  shop: "Shopping",
} as const;

export const themeSurfacesPanelId = (scheme: (typeof themeSurfacesSchemes)[number]): string =>
  `theme-surfaces-${scheme}`;
