export const colorsGeneratorSection = "Colours from one colour";

export const colorsGeneratorId = "colours-from-one-colour";

export const colorsGeneratorScope = "colours-from-one-colour-theme";

export const colorsGeneratorHeading = {
  link: "Colours from one colour",
  href: `#${colorsGeneratorId}`,
} as const;

declare module "@osechi/core" {
  interface OsechiPalettes {
    brand: true;
  }
}

export const colorsGeneratorNames = {
  input: "Brand colour",
  auto: "Pick the shade by lightness",
  turn: "Turn the hue by 60 degrees",
  shades: "The ten shades",
  base: "The shade of the brand colour",
  hex: "The ten shades in hex",
  button: "Button in the brand colour",
  light: "Light Button in the brand colour",
} as const;
