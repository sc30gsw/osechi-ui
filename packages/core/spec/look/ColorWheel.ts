import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { edgedThumbShadow, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const wheel = (props: PropsOf<"ColorWheel"> = {}) =>
  fixture("ColorWheel", { "aria-label": "Hue", ...props });

const thumb = { at: { part: "thumb" } } as const;

export const colorWheelLook: LookSpec = [
  looks(wheel(), "width", "180px"),
  looks(wheel(), "height", "180px"),
  looks(wheel({ disabled: true }), "opacity", statuses.disabledOpacity),
  looks(wheel(), "width", "20px", undefined, thumb),
  looks(wheel(), "height", "20px", undefined, thumb),
  looks(wheel(), "border-top-width", "3px", undefined, thumb),
  looks(wheel(), "border-top-color", "white", undefined, thumb),
  ...schemes.flatMap((scheme) => [
    looks(wheel(), "box-shadow", edgedThumbShadow(scheme), undefined, { ...thumb, scheme }),
    looks(wheel(), "outline-color", visualReference[scheme].accent, undefined, {
      ...thumb,
      scheme,
    }),
  ]),
  looks(wheel(), "outline-width", statuses.focusRingWidth, undefined, thumb),
  looks(wheel(), "outline-offset", statuses.focusRingOffset, undefined, thumb),
];
