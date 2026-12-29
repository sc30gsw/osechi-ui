import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { statuses } from "#/spec/look/reference.ts";

const jsonInput = (props: PropsOf<"JsonInput"> = {}) =>
  fixture("JsonInput", { "aria-label": "Settings", ...props });

const control = { at: { part: "input" } } as const;

export const jsonInputLook: LookSpec = [
  looks(jsonInput(), "border-top-width", "1px", undefined, control),
  looks(jsonInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, control),
  looks(jsonInput({ defaultValue: "{" }), "outline-width", "1px", undefined, control),
];
