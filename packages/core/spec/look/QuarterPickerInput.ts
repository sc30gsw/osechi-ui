import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const quarterPickerInput = (props: PropsOf<"QuarterPickerInput"> = {}) =>
  fixture("QuarterPickerInput", { "aria-label": "Start", ...props });

const at = { part: "input" };

export const quarterPickerInputLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(quarterPickerInput(), "color", visualReference[scheme].foreground, undefined, {
      at,
      scheme,
    }),
    looks(quarterPickerInput(), "border-top-color", visualReference[scheme].border, undefined, {
      at,
      scheme,
    }),
  ]),
  looks(quarterPickerInput(), "height", "40px", undefined, { at }),
  looks(quarterPickerInput(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(quarterPickerInput({ error: "Too late" }), "border-top-width", "2px", undefined, { at }),
  looks(quarterPickerInput(), "outline-style", "solid", undefined, { at, state: "focus-visible" }),
  looks(quarterPickerInput(), "border-top-color", visualReference.light.accent, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(quarterPickerInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
    at,
  }),
];
