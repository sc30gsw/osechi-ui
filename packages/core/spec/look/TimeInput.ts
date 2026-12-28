import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const timeInput = (props: PropsOf<"TimeInput"> = {}) =>
  fixture("TimeInput", { "aria-label": "Start", ...props });

const at = { part: "input" };

export const timeInputLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(timeInput(), "color", visualReference[scheme].foreground, undefined, { at, scheme }),
    looks(timeInput(), "background-color", visualReference[scheme].surface, undefined, {
      at,
      scheme,
    }),
  ]),
  looks(timeInput(), "height", "40px", undefined, { at }),
  looks(timeInput(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(timeInput({ error: "Too late" }), "outline-width", "1px", undefined, { at }),
  looks(timeInput(), "outline-width", statuses.focusRingWidth, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(timeInput(), "outline-color", visualReference.light.accent, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(timeInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
];
