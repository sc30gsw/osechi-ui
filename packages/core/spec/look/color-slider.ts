import { looks } from "#/spec/fixtures.ts";
import type { LookFixture, LookSpec } from "#/spec/format.ts";
import { edgedThumbShadow, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const thumb = { at: { part: "thumb" } } as const;
const ring = { ...thumb, pseudo: "::after" } as const;

export const colorSliderLooks = (slider: LookFixture): LookSpec => [
  looks(slider, "height", "20px", undefined, { at: { part: "sliderOverlay" } }),
  looks(slider, "width", "16px", undefined, thumb),
  looks(slider, "height", "16px", undefined, thumb),
  looks(slider, "border-top-width", "3px", undefined, thumb),
  looks(slider, "cursor", "grab", undefined, thumb),
  looks(slider, "outline-width", statuses.focusRingWidth, undefined, ring),
  looks(slider, "outline-offset", statuses.focusRingOffset, undefined, ring),
  ...schemes.flatMap((scheme) => [
    looks(slider, "border-top-color", "white", undefined, { ...thumb, scheme }),
    looks(slider, "box-shadow", edgedThumbShadow(scheme), undefined, {
      ...thumb,
      scheme,
    }),
    looks(slider, "outline-color", visualReference[scheme].accent, undefined, {
      ...ring,
      scheme,
    }),
  ]),
];
