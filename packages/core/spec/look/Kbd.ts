import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const kbd = (props: PropsOf<"Kbd"> = {}) => fixture("Kbd", props, "K");

const key = {
  light: {
    image: "linear-gradient(oklch(0 0 0 / 0.1), oklch(0 0 0 / 0.05))",
    edges:
      "0 0 0 0.0625rem oklch(0 0 0 / 0.25), inset 0 0.0625rem 0 0 oklch(1 0 0), inset 0 -0.09375rem 0 0 oklch(0 0 0 / 0.1)",
  },
  dark: {
    image: "linear-gradient(oklch(1 0 0 / 0.1), oklch(1 0 0 / 0.15))",
    edges:
      "0 0 0 0.0625rem oklch(1 0 0 / 0.15), inset 0 0.0625rem 0 0 oklch(1 0 0 / 0), inset 0 -0.09375rem 0 0 oklch(0 0 0 / 0.4)",
  },
} as const;

export const kbdLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(kbd(), "background-image", key[scheme].image, undefined, { scheme }),
    looks(kbd(), "box-shadow", key[scheme].edges, undefined, { scheme }),
    looks(kbd(), "color", visualReference[scheme].foreground, undefined, { scheme }),
  ]),
  looks(kbd(), "padding-inline-start", "0.225rem"),
  looks(kbd(), "padding-top", "0.175rem"),
  looks(kbd(), "padding-bottom", "0.20625rem"),
  looks(kbd(), "border-top-left-radius", "0.1875rem"),
  looks(kbd({ size: "xs" }), "font-size", "0.625rem"),
  looks(kbd(), "font-size", "0.75rem"),
  looks(kbd({ size: "md" }), "font-size", "0.875rem"),
  looks(kbd({ size: "lg" }), "font-size", "1rem"),
  looks(kbd({ size: "xl" }), "font-size", "1.25rem"),
];
