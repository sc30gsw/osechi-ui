import { fixture, looks, tabs } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { statuses, visualReference } from "#/spec/look/reference.ts";

const field = fixture("TextInput", { "aria-label": "Name" });
const disabledField = fixture("TextInput", { "aria-label": "Name", disabled: true });
const firstTab = { at: { of: "TabsTab", part: "root" } } as const;
const disabledFirstTab = tabs({ root: { defaultValue: "b" }, firstTab: { disabled: true } });

const focused = { state: "focus-visible" } as const;
const atInput = { at: { part: "input" } } as const;
const focusedPanel = { at: { of: "TabsPanel", part: "root" }, ...focused } as const;
const focusedInput = { ...atInput, ...focused } as const;
export const foundationsLook: LookSpec = [
  looks(field, "outline-style", "solid", undefined, focusedInput),
  looks(field, "outline-width", statuses.focusRingWidth, undefined, focusedInput),
  looks(field, "outline-color", visualReference.light.accent, undefined, focusedInput),
  looks(tabs(), "outline-style", "solid", undefined, { ...firstTab, ...focused }),
  looks(tabs(), "outline-width", statuses.focusRingWidth, undefined, { ...firstTab, ...focused }),
  looks(tabs(), "outline-offset", statuses.focusRingOffset, undefined, {
    ...firstTab,
    ...focused,
  }),
  looks(tabs(), "outline-style", "solid", undefined, focusedPanel),
  looks(tabs(), "outline-width", statuses.focusRingWidth, undefined, focusedPanel),
  looks(tabs(), "outline-offset", statuses.focusRingOffset, undefined, focusedPanel),
  looks(tabs(), "outline-color", visualReference.light.accent, undefined, focusedPanel),
  looks(disabledField, "opacity", statuses.disabledOpacity, undefined, atInput),
  looks(disabledField, "cursor", "not-allowed", undefined, atInput),
  looks(disabledField, "pointer-events", "auto", undefined, atInput),
  looks(disabledFirstTab, "opacity", statuses.disabledOpacity, undefined, firstTab),
  looks(disabledFirstTab, "cursor", "not-allowed", undefined, firstTab),
  looks(tabs(), "transition-property", "none", undefined, {
    ...firstTab,
    media: { reducedMotion: true },
  }),
];
