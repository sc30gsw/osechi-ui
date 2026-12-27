import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookProperty, LookSpec, Props } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const swatch = (props: Props = {}) =>
  unbuilt("ColorSwatch", { color: "rgba(255, 0, 0, 0.5)", ...props });

const swatchButton = swatch({ component: "button", "aria-label": "Red" });

const checkerboard = "repeating-conic-gradient(#efefef 0% 25%, #f7f7f7 0% 50%)";

const onPart = (part: string, property: LookProperty, value: string) =>
  schemes.map((scheme) => looks(swatch(), property, value, undefined, { at: { part }, scheme }));

export const colorSwatchLook: LookSpec = [
  looks(swatch(), "width", "1.75rem"),
  looks(swatch(), "height", "1.75rem"),
  ...onPart("alphaOverlay", "background-image", checkerboard),
  ...onPart("alphaOverlay", "background-size", "16px 16px"),
  ...onPart("shadowOverlay", "box-shadow", "inset 0 0 0 1px rgba(0, 0, 0, 0.1)"),
  ...onPart("colorOverlay", "background-color", "rgba(255, 0, 0, 0.5)"),
  looks(swatch(), "transform", "none", undefined, { state: "hover" }),
  looks(swatchButton, "transform", "scale(1.1)", undefined, { state: "hover" }),
  looks(swatchButton, "transform", statuses.pressedScale, undefined, { state: "pressed" }),
  looks(swatchButton, "transition-property", "none", undefined, { media: { reducedMotion: true } }),
  looks(swatchButton, "cursor", "pointer"),
  ...schemes.flatMap((scheme) => [
    looks(swatchButton, "outline-width", statuses.focusRingWidth, undefined, {
      scheme,
      state: "focus-visible",
    }),
    looks(swatchButton, "outline-offset", statuses.focusRingOffset, undefined, {
      scheme,
      state: "focus-visible",
    }),
    looks(swatchButton, "outline-color", visualReference[scheme].accent, undefined, {
      scheme,
      state: "focus-visible",
    }),
  ]),
];
