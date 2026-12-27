import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const pickerInputBase = (props: Partial<PropsOf<"PickerInputBase">> = {}) =>
  fixture("PickerInputBase", {
    "aria-label": "Start",
    type: "default",
    value: null,
    dropdownOpened: false,
    onDropdownChange: () => undefined,
    ...props,
  });

const at = { part: "input" };

export const pickerInputBaseLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(pickerInputBase(), "color", visualReference[scheme].foreground, undefined, {
      at,
      scheme,
    }),
    looks(pickerInputBase(), "border-top-color", visualReference[scheme].border, undefined, {
      at,
      scheme,
    }),
  ]),
  looks(pickerInputBase(), "height", "40px", undefined, { at }),
  looks(pickerInputBase(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(pickerInputBase({ error: "Too late" }), "border-top-width", "2px", undefined, { at }),
  looks(pickerInputBase(), "outline-style", "solid", undefined, { at, state: "focus-visible" }),
  looks(pickerInputBase(), "border-top-color", visualReference.light.accent, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(pickerInputBase({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
    at,
  }),
];
