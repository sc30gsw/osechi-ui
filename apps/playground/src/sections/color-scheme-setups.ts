export const colorSchemeSection = "Colour scheme";

export const colorSchemeId = "scheme-managers";

export const forcedSection = "Forced dark scheme";

export const memorySection = "Scheme held in memory";

export const playgroundColorSchemeKey = "playground-color-scheme";

export const schemeButtons = {
  light: "Light scheme",
  dark: "Dark scheme",
  auto: "Scheme of the system",
  toggle: "Toggle the scheme",
  clear: "Clear the stored scheme",
  forcedLight: "Light scheme inside the forced section",
  forcedToggle: "Toggle inside the forced section",
  forcedClear: "Clear inside the forced section",
  memoryDark: "Dark in the memory section",
  memoryClear: "Clear in the memory section",
} as const;

export const schemeTexts = {
  chosen: "Chosen scheme",
  computed: "Computed scheme",
  shownInDark: "Shown in the dark scheme",
  shownInLight: "Shown in the light scheme",
  hiddenInBoth: "Hidden in both schemes",
  flexShownInDark: "The dark scheme shows this Box, which has a display in its style",
  forcedChosen: "Chosen in the forced section",
  forcedShownInDark: "Inside the forced section, shown in dark",
  forcedShownInLight: "Inside the forced section, shown in light",
  memoryChosen: "Chosen in the memory section",
  memoryHeld: "Held by the memory manager",
  memoryShownInDark: "Inside the memory section, shown in dark",
  memoryNothing: "nothing",
  pageInput: "Input in the page's scheme",
  forcedInput: "Input in the forced dark scheme",
} as const;
