import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const timeInput = (props: PropsOf<"TimeInput"> = {}) =>
  fixture("TimeInput", { "aria-label": "Start", ...props });

const at = { part: "input" };

export const timeInputLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(timeInput(), "color", visualReference[scheme].foreground, undefined, { at, scheme }),
    looks(timeInput(), "border-top-color", visualReference[scheme].border, undefined, {
      at,
      scheme,
    }),
  ]),
  looks(timeInput(), "height", "40px", undefined, { at }),
  looks(timeInput(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(timeInput({ error: "Too late" }), "border-top-width", "2px", undefined, { at }),
  looks(timeInput(), "outline-style", "solid", undefined, { at, state: "focus-visible" }),
  looks(timeInput(), "border-top-color", visualReference.light.accent, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(timeInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
];
