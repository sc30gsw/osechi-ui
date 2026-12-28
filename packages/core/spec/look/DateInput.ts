import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const dateInput = (props: PropsOf<"DateInput"> = {}) =>
  fixture("DateInput", { "aria-label": "Start", ...props });

const at = { part: "input" };

export const dateInputLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(dateInput(), "color", visualReference[scheme].foreground, undefined, { at, scheme }),
    looks(dateInput(), "border-top-color", visualReference[scheme].border, undefined, {
      at,
      scheme,
    }),
  ]),
  looks(dateInput(), "height", "40px", undefined, { at }),
  looks(dateInput(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(dateInput({ error: "No date" }), "border-top-width", "2px", undefined, { at }),
  looks(dateInput(), "outline-style", "solid", undefined, { at, state: "focus-visible" }),
  looks(dateInput(), "border-top-color", visualReference.light.accent, undefined, {
    at,
    state: "focus-visible",
  }),
  looks(dateInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
];
