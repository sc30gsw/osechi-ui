export const fontSmoothing = [
  {
    property: "-webkit-font-smoothing",
    token: "--osechi-font-smoothing-webkit",
    smoothed: "antialiased",
  },
  {
    property: "-moz-osx-font-smoothing",
    token: "--osechi-font-smoothing-mac",
    smoothed: "grayscale",
  },
] as const;

export const fontSmoothingOfTheBrowser = "auto";
