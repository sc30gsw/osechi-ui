import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { motion, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const skipLink = () => fixture("SkipLink", { target: "content" }, "Skip to the content");

export const skipLinkLook: LookSpec = [
  looks(skipLink(), "font-size", "0.875rem"),
  looks(skipLink(), "font-weight", "500"),
  looks(skipLink(), "height", "2.5rem"),
  looks(skipLink(), "border-top-left-radius", "1.5rem"),
  looks(skipLink(), "outline-width", statuses.focusRingWidth, undefined, {
    state: "focus-visible",
  }),
  looks(skipLink(), "outline-offset", statuses.focusRingOffset),
  looks(skipLink(), "transition-property", "transform"),
  looks(skipLink(), "transition-duration", "250ms"),
  looks(skipLink(), "transition-timing-function", motion.out),
  looks(skipLink(), "transition-property", "none", undefined, { media: { reducedMotion: true } }),
  ...schemes.flatMap((scheme) => {
    const { foreground, overlay, overlayShadow } = visualReference[scheme];
    return [
      looks(skipLink(), "background-color", overlay, undefined, { scheme }),
      looks(skipLink(), "color", foreground, undefined, { scheme }),
      looks(skipLink(), "box-shadow", overlayShadow, undefined, { scheme }),
    ];
  }),
];
