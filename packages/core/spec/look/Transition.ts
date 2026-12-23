import { fixture, looks } from "#/spec/fixtures.ts";
import { type LookSpec, styledChild } from "#/spec/format.ts";
import { functionalReference, motion } from "#/spec/look/reference.ts";

const shownFade = fixture("Transition", { mounted: true }, styledChild);
const shownScaleY = fixture(
  "Transition",
  { mounted: true, transition: "scale-y", duration: 400 },
  styledChild,
);

export const transitionLook: LookSpec = [
  looks(shownFade, "opacity", "1"),
  looks(shownFade, "transition-property", "opacity"),
  looks(shownFade, "transition-duration", functionalReference.transition.duration),
  looks(shownFade, "transition-timing-function", motion.smooth),
  looks(shownScaleY, "transition-property", "transform, opacity"),
  looks(shownScaleY, "transition-duration", "400ms"),
  looks(shownFade, "transition-duration", "0s", undefined, { media: { reducedMotion: true } }),
];
