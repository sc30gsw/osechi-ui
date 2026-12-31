export const fallbackColours = {
  "surface-page": "var(--osechi-color-body)",
  "surface-panel": "var(--osechi-color-surface)",
  "surface-panel-2": "var(--osechi-color-segment)",
  "surface-sunken": "var(--osechi-color-fill)",
  "surface-muted": "var(--osechi-color-surface-muted, var(--osechi-color-default))",
  "surface-input": "var(--osechi-color-surface-input, var(--osechi-color-surface))",
  track: "var(--osechi-color-track, var(--osechi-color-default))",
  success: "var(--osechi-color-success, var(--osechi-color-teal-8))",
} as const;

export function fallbackColourOf(name: string): string | undefined {
  return Object.hasOwn(fallbackColours, name)
    ? fallbackColours[name as keyof typeof fallbackColours]
    : undefined;
}
