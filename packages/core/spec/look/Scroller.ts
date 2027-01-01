import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const both = fixture("Scroller", { showStartControl: true, showEndControl: true }, "Content");
const control = { at: { part: "control" } } as const;

export const scrollerLook: LookSpec = [
  ...schemes.map((scheme) =>
    looks(both, "color", visualReference[scheme].muted, undefined, { ...control, scheme }),
  ),
  ...schemes.map((scheme) =>
    looks(both, "color", visualReference[scheme].foreground, undefined, {
      ...control,
      scheme,
      state: "pressed",
    }),
  ),
  looks(both, "opacity", "1", undefined, control),
  looks(fixture("Scroller", {}, "Content"), "opacity", "0", undefined, control),
  looks(both, "transition-property", "opacity, color", undefined, control),
  looks(both, "transition-property", "none", undefined, {
    ...control,
    media: { reducedMotion: true },
  }),
];
