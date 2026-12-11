import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { statuses } from "#/spec/look/reference.ts";

const textInput = (props: Record<string, unknown> = {}) =>
  fixture("TextInput", { "aria-label": "Field", ...props });

export const textInputLook: LookSpec = [
  looks(textInput(), "border-top-width", "1px", undefined, { at: { part: "input" } }),
  looks(textInput({ variant: "unstyled" }), "background-color", "transparent", undefined, {
    at: { part: "input" },
  }),
  looks(textInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
    at: { part: "input" },
  }),
  looks(textInput({ error: "Required" }), "border-top-width", "2px", undefined, {
    at: { part: "input" },
  }),
  looks(textInput({ description: "Hint" }), "font-size", "12px", undefined, {
    at: { part: "description" },
  }),
  looks(textInput({ error: "Wrong" }), "font-size", "12px", undefined, { at: { part: "error" } }),
];
