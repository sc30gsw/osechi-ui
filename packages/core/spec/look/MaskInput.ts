import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { statuses } from "#/spec/look/reference.ts";

const maskInput = (props: Partial<PropsOf<"MaskInput">> = {}) =>
  fixture("MaskInput", { "aria-label": "Phone", mask: "999", ...props });

const control = { at: { part: "input" } } as const;

export const maskInputLook: LookSpec = [
  looks(maskInput(), "border-top-width", "1px", undefined, control),
  looks(maskInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, control),
  looks(maskInput({ error: "Wrong" }), "outline-width", "1px", undefined, control),
];
