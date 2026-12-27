import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const kbd = (props: PropsOf<"Kbd"> = {}) => fixture("Kbd", props, "K");

export const kbdLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(kbd(), "background-color", visualReference[scheme].neutral, undefined, { scheme }),
    looks(kbd(), "color", visualReference[scheme].neutralForeground, undefined, { scheme }),
  ]),
  looks(kbd(), "height", "1.5rem"),
  looks(kbd(), "padding-inline-start", "0.5rem"),
  looks(kbd(), "padding-top", "0px"),
  looks(kbd(), "border-top-left-radius", "0.5rem"),
  looks(kbd(), "border-top-width", "0px"),
  looks(kbd(), "font-size", "0.875rem"),
  looks(kbd(), "font-weight", "500"),
  looks(kbd({ size: "xs" }), "font-size", "0.75rem"),
  looks(kbd({ size: "md" }), "font-size", "1rem"),
  looks(kbd({ size: "lg" }), "font-size", "1.125rem"),
  looks(kbd({ size: "xl" }), "font-size", "1.25rem"),
];
