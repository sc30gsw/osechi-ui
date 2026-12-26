import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const timePicker = (props: PropsOf<"TimePicker"> = {}) =>
  fixture("TimePicker", {
    label: "Start",
    hoursInputLabel: "Hours",
    minutesInputLabel: "Minutes",
    ...props,
  });

const at = { part: "input" };

export const timePickerLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(timePicker(), "color", visualReference[scheme].foreground, undefined, { at, scheme }),
    looks(timePicker(), "border-top-color", visualReference[scheme].border, undefined, {
      at,
      scheme,
    }),
  ]),
  looks(timePicker(), "height", "40px", undefined, { at }),
  looks(timePicker(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(timePicker({ error: "Too late" }), "border-top-width", "2px", undefined, { at }),
  looks(timePicker(), "outline-style", "solid", undefined, { at, state: "focus-visible" }),
  looks(timePicker(), "border-top-color", visualReference.light.accent, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(timePicker({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
];
