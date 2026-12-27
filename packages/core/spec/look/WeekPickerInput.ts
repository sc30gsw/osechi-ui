import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const weekPickerInput = (props: PropsOf<"WeekPickerInput"> = {}) =>
  fixture("WeekPickerInput", { "aria-label": "Start", ...props });

const at = { part: "input" };

export const weekPickerInputLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(weekPickerInput(), "color", visualReference[scheme].foreground, undefined, {
      at,
      scheme,
    }),
    looks(weekPickerInput(), "border-top-color", visualReference[scheme].border, undefined, {
      at,
      scheme,
    }),
  ]),
  looks(weekPickerInput(), "height", "40px", undefined, { at }),
  looks(weekPickerInput(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(weekPickerInput({ error: "Too late" }), "border-top-width", "2px", undefined, { at }),
  looks(weekPickerInput(), "outline-style", "solid", undefined, { at, state: "focus-visible" }),
  looks(weekPickerInput(), "border-top-color", visualReference.light.accent, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(weekPickerInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
    at,
  }),
];
