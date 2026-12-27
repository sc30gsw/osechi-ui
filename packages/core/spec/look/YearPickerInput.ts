import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const yearPickerInput = (props: PropsOf<"YearPickerInput"> = {}) =>
  fixture("YearPickerInput", { "aria-label": "Start", ...props });

const at = { part: "input" };

export const yearPickerInputLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(yearPickerInput(), "color", visualReference[scheme].foreground, undefined, {
      at,
      scheme,
    }),
    looks(yearPickerInput(), "border-top-color", visualReference[scheme].border, undefined, {
      at,
      scheme,
    }),
  ]),
  looks(yearPickerInput(), "height", "40px", undefined, { at }),
  looks(yearPickerInput(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(yearPickerInput({ error: "Too late" }), "border-top-width", "2px", undefined, { at }),
  looks(yearPickerInput(), "outline-style", "solid", undefined, { at, state: "focus-visible" }),
  looks(yearPickerInput(), "border-top-color", visualReference.light.accent, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(yearPickerInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
    at,
  }),
];
