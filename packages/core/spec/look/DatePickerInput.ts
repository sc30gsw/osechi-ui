import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const datePickerInput = (props: PropsOf<"DatePickerInput"> = {}) =>
  fixture("DatePickerInput", { "aria-label": "Start", ...props });

const at = { part: "input" };

export const datePickerInputLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(datePickerInput(), "color", visualReference[scheme].foreground, undefined, {
      at,
      scheme,
    }),
    looks(datePickerInput(), "border-top-color", visualReference[scheme].border, undefined, {
      at,
      scheme,
    }),
  ]),
  looks(datePickerInput(), "height", "40px", undefined, { at }),
  looks(datePickerInput(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(datePickerInput({ error: "Too late" }), "border-top-width", "2px", undefined, { at }),
  looks(datePickerInput(), "outline-style", "solid", undefined, { at, state: "focus-visible" }),
  looks(datePickerInput(), "border-top-color", visualReference.light.accent, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(datePickerInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
    at,
  }),
];
