import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const numberInput = (props: PropsOf<"NumberInput"> = {}) =>
  fixture("NumberInput", { "aria-label": "Price", ...props });

const input = { at: { part: "input" } } as const;
const control = { at: { part: "control" } } as const;

export const numberInputLook: LookSpec = [
  ...schemes.map((scheme) =>
    looks(numberInput(), "background-color", visualReference[scheme].surface, undefined, {
      ...input,
      scheme,
    }),
  ),
  looks(numberInput(), "height", "40px", undefined, input),
  looks(numberInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, input),
  looks(numberInput({ error: "Wrong" }), "outline-width", "1px", undefined, input),
  looks(numberInput(), "background-color", "transparent", undefined, control),
  looks(numberInput(), "transition-duration", "0.15s", undefined, control),
  looks(numberInput({ size: "xl" }), "width", "40px", undefined, control),
  looks(numberInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, control),
];
