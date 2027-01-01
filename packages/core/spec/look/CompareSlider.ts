import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const compare = (props: PropsOf<"CompareSlider"> = {}) =>
  fixture("CompareSlider", { "aria-label": "Compare", h: 100, ...props });

const handle = { at: { part: "handle" } } as const;
const divider = { at: { part: "divider" } } as const;

export const compareSliderLook: LookSpec = [
  looks(compare(), "background-color", "#fff", undefined, divider),
  looks(compare(), "width", "0.125rem", undefined, divider),
  looks(compare(), "background-color", "#fff", undefined, handle),
  looks(compare(), "color", "#000", undefined, handle),
  looks(compare(), "width", "2.25rem", undefined, handle),
  looks(compare(), "height", "2.25rem", undefined, handle),
  looks(compare({ handle: "Grip" }), "background-color", "transparent", undefined, handle),
  looks(compare({ handle: "Grip" }), "box-shadow", "none", undefined, handle),
  looks(compare({ disabled: true }), "pointer-events", "none", undefined, handle),
  looks(compare({ disabled: true }), "opacity", "0.5", undefined, handle),
  looks(compare({ withHandle: false }), "opacity", "0", undefined, handle),
  looks(compare(), "transition-property", "none", undefined, {
    ...handle,
    media: { reducedMotion: true },
  }),
  looks(compare({ transition: true }), "transition-duration", "0s", undefined, {
    ...divider,
    media: { reducedMotion: true },
  }),
];
