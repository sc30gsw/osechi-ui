import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { edgedThumbShadow, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const picker = (props: PropsOf<"ColorPicker"> = {}) =>
  fixture("ColorPicker", {
    defaultValue: "#ff0000",
    format: "hexa",
    saturationLabel: "Shade",
    hueLabel: "Hue",
    alphaLabel: "Opacity",
    swatches: ["#00ff00"],
    ...props,
  });

const area = { at: { part: "saturationOverlay" } } as const;
const thumb = { at: { part: "thumb" } } as const;
const ring = { ...thumb, pseudo: "::after" } as const;
const chosen = { at: { part: "swatch" }, pseudo: "::before" } as const;

export const colorPickerLook: LookSpec = [
  looks(picker(), "background-color", "rgb(255, 0, 0)", undefined, area),
  looks(picker(), "border-top-left-radius", "8px", undefined, area),
  looks(picker(), "width", "16px", undefined, thumb),
  looks(picker(), "border-top-width", "3px", undefined, thumb),
  looks(picker(), "width", "42px", undefined, { at: { part: "preview" } }),
  looks(picker(), "border-top-left-radius", "4px", undefined, { at: { part: "swatch" } }),
  looks(
    picker({ swatches: ["#ff0000"] }),
    "border-top-left-radius",
    "calc(15% + 4px)",
    undefined,
    chosen,
  ),
  looks(picker(), "outline-width", statuses.focusRingWidth, undefined, ring),
  looks(picker(), "outline-offset", statuses.focusRingOffset, undefined, ring),
  ...schemes.flatMap((scheme) => [
    looks(picker(), "box-shadow", edgedThumbShadow(scheme), undefined, {
      ...thumb,
      scheme,
    }),
    looks(picker(), "outline-color", visualReference[scheme].accent, undefined, {
      ...ring,
      scheme,
    }),
  ]),
];
