import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec, Props } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const pillsInput = (props: Props = {}, field: Props = {}) =>
  unbuilt("PillsInput", props, [
    unbuilt("Pill.Group", {}, [
      unbuilt("Pill", {}, "Solid"),
      unbuilt("PillsInput.Field", { "aria-label": "Skills", ...field }),
    ]),
  ]);

const frame = { at: { part: "input" } } as const;
const pill = { at: { of: "Pill", part: "root" } } as const;
const field = { at: { of: "PillsInputField", part: "root" } } as const;

export const pillsInputLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(pillsInput(), "background-color", visualReference[scheme].neutral, undefined, {
      scheme,
      ...pill,
    }),
    looks(
      pillsInput({ variant: "filled" }),
      "background-color",
      visualReference[scheme].surface,
      undefined,
      { scheme, ...pill },
    ),
  ]),
  looks(pillsInput(), "border-top-width", "1px", undefined, frame),
  looks(pillsInput({ error: "Required" }), "border-top-width", "2px", undefined, frame),
  looks(pillsInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, frame),
  looks(pillsInput({}, { disabled: true }), "opacity", statuses.disabledOpacity, undefined, frame),
  looks(pillsInput(), "height", "40px", undefined, frame),
  looks(pillsInput(), "background-color", "transparent", undefined, field),
  looks(pillsInput(), "border-top-width", "0px", undefined, field),
];
