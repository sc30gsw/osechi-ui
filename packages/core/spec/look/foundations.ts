import { fixture, looks, tabs } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { statuses, visualReference } from "#/spec/look/reference.ts";

const field = fixture("TextInput", { "aria-label": "Name" });
const disabledField = fixture("TextInput", { "aria-label": "Name", disabled: true });
const firstTab = { at: { of: "TabsTab", part: "root" } } as const;
const disabledFirstTab = tabs({ root: { defaultValue: "b" }, firstTab: { disabled: true } });

const focused = { state: "focus-visible" } as const;

export const foundationsLook: LookSpec = [
  looks(field, "outline-style", "solid", undefined, focused),
  looks(field, "outline-width", statuses.focusRingWidth, undefined, focused),
  looks(field, "outline-color", visualReference.light.accent, undefined, focused),
  looks(tabs(), "outline-style", "solid", undefined, { ...firstTab, ...focused }),
  looks(tabs(), "outline-width", statuses.focusRingWidth, undefined, { ...firstTab, ...focused }),
  looks(tabs(), "outline-offset", statuses.focusRingOffset, undefined, {
    ...firstTab,
    ...focused,
  }),
  looks(disabledField, "opacity", statuses.disabledOpacity),
  looks(disabledField, "cursor", "not-allowed"),
  looks(disabledField, "pointer-events", "none"),
  looks(disabledFirstTab, "opacity", statuses.disabledOpacity, undefined, firstTab),
  looks(disabledFirstTab, "cursor", "not-allowed", undefined, firstTab),
  looks(tabs(), "transition-property", "none", undefined, {
    ...firstTab,
    media: { reducedMotion: true },
  }),
];
