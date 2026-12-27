import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import {
  dayReference,
  mix,
  motion,
  schemes,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const grid = (props: Partial<PropsOf<"TimeGrid">> = {}) =>
  fixture("TimeGrid", { data: ["10:00"], ...props });

const chosen = (props: Partial<PropsOf<"TimeGrid">> = {}) => grid({ value: "10:00", ...props });

function look(
  shown: ReturnType<typeof grid>,
  property: LookProperty,
  value: string,
  placement: Parameters<typeof looks>[4] = {},
) {
  return looks(shown, property, value, undefined, { at: { part: "control" }, ...placement });
}

export const timeGridLook: LookSpec = [
  look(grid(), "font-size", "0.875rem"),
  look(grid(), "font-weight", dayReference.fontWeight),
  look(grid(), "padding-top", "0.21875rem"),
  look(grid(), "padding-inline-start", "0.875rem"),
  look(grid(), "border-top-width", "1px"),
  look(grid(), "height", "40px"),
  look(grid(), "height", "36px", { media: { width: "md" } }),
  look(grid({ size: "lg" }), "height", "calc(1.125rem * 20 / 7)"),
  look(grid({ size: "lg" }), "height", "calc(1.125rem * 18 / 7)", { media: { width: "md" } }),
  look(grid({ size: "1.5em" }), "height", "calc(1.5rem * 20 / 7)"),
  look(grid(), "border-start-start-radius", dayReference.radius),
  look(grid(), "cursor", "pointer"),
  look(grid(), "transform", statuses.pressedScale, { state: "pressed" }),
  look(grid({ disabled: true }), "transform", "none", { state: "pressed" }),
  look(grid(), "transition-property", "transform, background-color"),
  look(grid(), "transition-duration", `${motion.press}, ${motion.colour}`),
  look(grid(), "transition-timing-function", `${motion.smooth}, ${motion.out}`),
  look(grid(), "transition-property", "none", { media: { reducedMotion: true } }),
  look(grid({ disabled: true }), "opacity", statuses.disabledOpacity),
  look(grid({ disabled: true }), "cursor", "not-allowed"),
  looks(grid(), "column-gap", "0.5rem", undefined, { at: { part: "simpleGrid" } }),
  ...schemes.flatMap((scheme) => {
    const { accent, accentForeground, background, foreground, surface, surfaceShadow } =
      visualReference[scheme];
    return [
      look(grid(), "background-color", surface, { scheme }),
      look(grid(), "color", foreground, { scheme }),
      look(grid(), "border-top-color", "transparent", { scheme }),
      look(grid(), "box-shadow", surfaceShadow, { scheme }),
      look(grid(), "background-color", background, { scheme, state: "hover" }),
      look(grid(), "background-color", background, { scheme, state: "pressed" }),
      look(grid({ disabled: true }), "background-color", surface, { scheme, state: "hover" }),
      look(chosen(), "background-color", accent, { scheme }),
      look(chosen(), "color", accentForeground, { scheme }),
      look(chosen(), "border-top-color", "transparent", { scheme }),
      look(chosen(), "box-shadow", "none", { scheme }),
      look(chosen(), "background-color", mix(accent, 90, accentForeground, 10), {
        scheme,
        state: "hover",
      }),
      look(chosen(), "background-color", mix(accent, 90, accentForeground, 10), {
        scheme,
        state: "pressed",
      }),
      look(chosen({ disabled: true }), "background-color", accent, { scheme, state: "hover" }),
      look(grid(), "outline-width", statuses.focusRingWidth, { scheme, state: "focus-visible" }),
      look(grid(), "outline-offset", statuses.focusRingOffset, { scheme, state: "focus-visible" }),
      look(grid(), "outline-color", accent, { scheme, state: "focus-visible" }),
    ];
  }),
];
