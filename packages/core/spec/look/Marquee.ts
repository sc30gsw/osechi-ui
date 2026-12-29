import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const marquee = (props: PropsOf<"Marquee"> = {}) => fixture("Marquee", props, "Tea");

const content = { at: { part: "content" } } as const;

export const marqueeLook: LookSpec = [
  looks(marquee(), "animation-duration", "100s", undefined, content),
  looks(marquee({ duration: 2000 }), "animation-duration", "2s", undefined, content),
  looks(marquee(), "animation-timing-function", "linear", undefined, content),
  looks(marquee(), "animation-name", "none", undefined, {
    ...content,
    media: { reducedMotion: true },
  }),
  looks(marquee(), "column-gap", "1rem", undefined, content),
  looks(marquee({ gap: "xl" }), "column-gap", "2rem", undefined, content),
  looks(marquee(), "overflow", "hidden"),
];
