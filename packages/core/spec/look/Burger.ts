import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { motion, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const burger = (props: PropsOf<"Burger"> = {}) =>
  fixture("Burger", { "aria-label": "Menu", ...props });

const lines = { at: { part: "burger" } } as const;
const reducedMotion = { media: { reducedMotion: true } } as const;

export const burgerLook: LookSpec = [
  looks(burger(), "background-color", "transparent"),
  looks(burger(), "border-top-width", "0px"),
  looks(burger(), "border-top-left-radius", "9999px"),
  looks(burger(), "cursor", "pointer"),
  looks(burger({ disabled: true }), "cursor", "not-allowed"),
  looks(burger({ disabled: true }), "opacity", statuses.disabledOpacity),
  looks(burger(), "transform", "scale(0.95)", undefined, { state: "pressed" }),
  looks(burger(), "transition-property", "transform, background-color"),
  looks(burger(), "transition-duration", `${motion.press}, ${motion.colour}`),
  looks(burger(), "transition-timing-function", `${motion.smooth}, ${motion.out}`),
  looks(burger(), "transition-property", "none", undefined, reducedMotion),
  looks(burger(), "width", "2rem"),
  looks(burger(), "height", "2rem"),
  looks(burger(), "padding-inline-start", "0.25rem"),
  looks(burger(), "padding-top", "0.25rem"),
  looks(burger(), "width", "1.5rem", undefined, lines),
  looks(burger(), "height", "2px", undefined, lines),
  looks(
    burger(),
    "transition-property",
    "background-color, transform, transform-origin",
    undefined,
    lines,
  ),
  looks(burger(), "transition-duration", "250ms", undefined, lines),
  looks(burger(), "transition-timing-function", "ease", undefined, lines),
  looks(burger(), "transition-property", "none", undefined, { ...lines, ...reducedMotion }),
  looks(burger({ opened: true }), "background-color", "transparent", undefined, lines),
  ...(["leftArrow", "rightArrow"] as const).map((closedState) =>
    looks(
      burger({ opened: true, closedState }),
      "background-color",
      visualReference.light.foreground,
      undefined,
      { ...lines, scheme: "light" },
    ),
  ),
  ...schemes.flatMap((scheme) => [
    ...(["hover", "pressed"] as const).flatMap((state) => [
      looks(burger(), "background-color", visualReference[scheme].neutral, undefined, {
        scheme,
        state,
      }),
      looks(burger({ disabled: true }), "background-color", "transparent", undefined, {
        scheme,
        state,
      }),
    ]),
    looks(burger(), "background-color", visualReference[scheme].foreground, undefined, {
      ...lines,
      scheme,
    }),
    looks(burger(), "outline-width", statuses.focusRingWidth, undefined, {
      scheme,
      state: "focus-visible",
    }),
    looks(burger(), "outline-offset", statuses.focusRingOffset, undefined, {
      scheme,
      state: "focus-visible",
    }),
    looks(burger(), "outline-color", visualReference[scheme].accent, undefined, {
      scheme,
      state: "focus-visible",
    }),
  ]),
];
