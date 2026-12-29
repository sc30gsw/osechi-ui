export const colourFunctionsSection = "Colour functions";

export const colourFunctionsId = "read-a-colour";

export const colourFunctionsHeading = {
  link: "Colour functions",
  href: "#read-a-colour",
} as const;

export const colourFunctionsNames = {
  input: "Colour to read",
  rgba: "toRgba of the colour",
  darken: "darken by 20% of the colour",
  lighten: "lighten by 20% of the colour",
  alpha: "alpha 0.5 of the colour",
  luminance: "luminance of the colour",
  light: "isLightColor of the colour",
} as const;

export const colourFunctionsSamples = {
  hex: "#12B886",
  hsl: "hsla(300, 50%, 25%, 0.75)",
  oklch: "oklch(0.5 0.1 250)",
  capitals: "RGB(18 184 134)",
  nothing: "not a colour",
} as const;
