import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const monthPickerInput = (props: PropsOf<"MonthPickerInput"> = {}) =>
  fixture("MonthPickerInput", { "aria-label": "Start", ...props });

const at = { part: "input" };

export const monthPickerInputLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(monthPickerInput(), "color", visualReference[scheme].foreground, undefined, {
      at,
      scheme,
    }),
    looks(monthPickerInput(), "border-top-color", visualReference[scheme].border, undefined, {
      at,
      scheme,
    }),
  ]),
  looks(monthPickerInput(), "height", "40px", undefined, { at }),
  looks(monthPickerInput(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(monthPickerInput({ error: "Too late" }), "border-top-width", "2px", undefined, { at }),
  looks(monthPickerInput(), "outline-style", "solid", undefined, { at, state: "focus-visible" }),
  looks(monthPickerInput(), "border-top-color", visualReference.light.accent, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(monthPickerInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
    at,
  }),
];
