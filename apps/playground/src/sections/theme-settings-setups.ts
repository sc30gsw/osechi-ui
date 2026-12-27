export const themeSettingsSection = "Theme settings";

export const themeSettingsId = "settings-of-the-theme";

export const themeSettingsHeading = {
  link: "Theme settings",
  href: `#${themeSettingsId}`,
} as const;

export const themeSettingsScope = "theme-settings-scope";

export const themeSettingsPrefix = "menu-of-ours";

export const themeSettingsSwitches = {
  scale: "Everything half as large again",
  breakpoints: "Three columns on wide screens only",
  fontWeights: "Heavier medium, lighter regular",
  cursorType: "Default cursor",
  disabledOpacity: "Fainter disabled parts",
  fontSmoothing: "Font smoothing",
  focusRingAlways: "Focus ring at a press too",
  focusRingNever: "No focus ring",
  focusClassName: "Focus look of the app",
  activeClassName: "Press look of the app",
  ownSizes: "Sizes under names of our own",
  fontFamily: "Serif, headings too",
  other: "Taller hero, from the theme's other",
  classNamesPrefix: "Another prefix for the part names",
  withStaticClasses: "Leave the part names out",
} as const;

export const themeSettingsNames = {
  button: "Save the menu",
  soldOut: "Sold out",
  text: "Eight guests on New Year's Day",
  hero: "Hero",
  heading: "Dishes for the first three days",
  dishes: "Dishes in columns",
  readout: "What a component reads from the theme",
  shade: "The twelfth shade of our palette",
  read: "Read the part names of the button above",
  partNames: "Part names",
} as const;

export const themeSettingsHero = { off: "3rem", on: "7rem" } as const;

export const themeSettingsClasses = {
  focus: "theme-settings-own-focus",
  press: "theme-settings-own-press",
} as const;

export const themeSettingsOwnSize = { name: "banquet", spacing: "50px", fontSize: "40px" } as const;

export const themeSettingsBreakpoints = { banquet: "30em", md: "120em" } as const;

export const themeSettingsDishes = ["Black beans", "Rolled omelette", "Herring roe"] as const;

export const themeSettingsScale = 1.5;

export const themeSettingsDisabledOpacity = 0.25;

export const themeSettingsFont = "Georgia, serif";

export const themeSettingsPalette = [
  "#fff0f0",
  "#ffdede",
  "#ffc2c2",
  "#ff9b9b",
  "#f76d6d",
  "#e84848",
  "#cf2f2f",
  "#ad2424",
  "#8c1d1d",
  "#6f1717",
  "#541111",
  "#3a0b0b",
] as const;
