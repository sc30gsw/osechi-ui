export const selectorsTheAccessibilityAddonLeavesUnscanned = [
  ".sb-wrapper",
  "#storybook-docs",
  "#storybook-highlights-root",
];

export const globalSwitchesThatSkipTheAccessibilityScan = [["a11y", "manual"], ["ghostStories"]];

export function withoutTheScan(globals: Record<string, unknown>): Record<string, unknown> {
  return { ...globals, a11y: { manual: true } };
}
