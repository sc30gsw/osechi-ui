import { fixture, looks, tabs } from "#/spec/fixtures.ts";
import { type LookSpec, styledChild } from "#/spec/format.ts";
import { functionalReference, motion, statuses, visualReference } from "#/spec/look/reference.ts";

const field = fixture("TextInput", { "aria-label": "Name" });
const disabledField = fixture("TextInput", { "aria-label": "Name", disabled: true });
const firstTab = { at: { of: "TabsTab", part: "root" } } as const;
const disabledFirstTab = tabs({ root: { defaultValue: "b" }, firstTab: { disabled: true } });

const focused = { state: "focus-visible" } as const;
const atInput = { at: { part: "input" } } as const;
const focusedInput = { ...atInput, ...focused } as const;
const shownFade = fixture("Transition", { mounted: true }, styledChild);
const shownScaleY = fixture(
  "Transition",
  { mounted: true, transition: "scale-y", duration: 400 },
  styledChild,
);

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
  looks(disabledField, "opacity", statuses.disabledOpacity, undefined, atInput),
  looks(disabledField, "cursor", "not-allowed", undefined, atInput),
  looks(disabledField, "pointer-events", "none", undefined, atInput),
  looks(disabledFirstTab, "opacity", statuses.disabledOpacity, undefined, firstTab),
  looks(disabledFirstTab, "cursor", "not-allowed", undefined, firstTab),
  looks(tabs(), "transition-property", "none", undefined, {
    ...firstTab,
    media: { reducedMotion: true },
  }),
  looks(shownFade, "opacity", "1"),
  looks(shownFade, "transition-property", "opacity"),
  looks(shownFade, "transition-duration", functionalReference.transition.duration),
  looks(shownFade, "transition-timing-function", motion.smooth),
  looks(shownScaleY, "transition-property", "transform, opacity"),
  looks(shownScaleY, "transition-duration", "400ms"),
  looks(shownFade, "transition-duration", "0s", undefined, { media: { reducedMotion: true } }),
];
