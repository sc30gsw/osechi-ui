import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { statuses } from "#/spec/look/reference.ts";

const fileInput = (props: PropsOf<"FileInput"> = {}) =>
  fixture("FileInput", { "aria-label": "Receipt", placeholder: "Pick a file", ...props });

const control = { at: { part: "input" } } as const;

export const fileInputLook: LookSpec = [
  looks(fileInput(), "height", "40px", undefined, control),
  looks(fileInput(), "text-align", "start", undefined, control),
  looks(fileInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, control),
  looks(fileInput(), "text-overflow", "ellipsis", undefined, { at: { part: "placeholder" } }),
];
