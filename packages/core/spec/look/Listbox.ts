import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const list = (props: PropsOf<"Listbox"> = {}) =>
  fixture("Listbox", { "aria-label": "City", data: ["Tokyo"], ...props });

const option = { at: { part: "option" } } as const;

export const listboxLook: LookSpec = [
  ...schemes.map((scheme) =>
    looks(list(), "color", visualReference[scheme].foreground, undefined, { ...option, scheme }),
  ),
  looks(list(), "height", "36px", undefined, option),
  looks(list(), "border-top-left-radius", "16px", undefined, option),
  looks(list(), "background-color", "transparent", undefined, option),
  looks(list(), "cursor", "pointer", undefined, option),
  looks(list({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, option),
  looks(list({ disabled: true }), "cursor", "not-allowed", undefined, option),
  looks(list(), "outline-style", "solid", undefined, { ...option, state: "focus-visible" }),
  looks(list(), "transition-property", "none", undefined, {
    ...option,
    media: { reducedMotion: true },
  }),
];
