import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { statuses } from "#/spec/look/reference.ts";

const textarea = (props: PropsOf<"Textarea"> = {}) =>
  fixture("Textarea", { "aria-label": "Notes", ...props });

const control = { at: { part: "input" } } as const;

export const textareaLook: LookSpec = [
  looks(textarea(), "border-top-width", "1px", undefined, control),
  looks(textarea({ variant: "unstyled" }), "background-color", "transparent", undefined, control),
  looks(textarea({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, control),
  looks(textarea({ error: "Required" }), "border-top-width", "2px", undefined, control),
  looks(textarea({ bottomSection: "0/500" }), "height", "28px", undefined, {
    at: { part: "bottomSection" },
  }),
];
