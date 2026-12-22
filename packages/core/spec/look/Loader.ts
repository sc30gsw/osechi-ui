import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const loader = (props: PropsOf<"Loader"> = {}) => fixture("Loader", props);

export const loaderLook: LookSpec = [
  looks(loader(), "width", "1.5rem"),
  looks(loader(), "height", "1.5rem"),
  looks(loader({ size: "xs" }), "width", "0.75rem"),
  looks(loader({ size: "sm" }), "width", "1rem"),
  looks(loader({ size: "md" }), "width", "1.5rem"),
  looks(loader({ size: "lg" }), "width", "2rem"),
  looks(loader({ size: "xl" }), "width", "2.5rem"),
  looks(loader({ type: "oval" }), "animation-duration", "0.75s"),
  looks(loader({ type: "oval" }), "animation-name", "none", undefined, {
    media: { reducedMotion: true },
  }),
  looks(loader({ type: "bars" }), "animation-name", "none", undefined, {
    media: { reducedMotion: true },
  }),
  looks(loader({ type: "dots" }), "animation-name", "none", undefined, {
    media: { reducedMotion: true },
  }),
];
