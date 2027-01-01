import { looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { openCard } from "#/spec/hover-card-reference.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const card = openCard({ withArrow: true, transitionProps: undefined });
const dropdown = { at: { part: "dropdown" } } as const;

export const hoverCardLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const { foreground, overlayShadow, surface } = visualReference[scheme];
    return [
      looks(card, "background-color", surface, undefined, { ...dropdown, scheme }),
      looks(card, "background-color", surface, undefined, { at: { part: "arrow" }, scheme }),
      looks(card, "color", foreground, undefined, { ...dropdown, scheme }),
      looks(card, "box-shadow", overlayShadow, undefined, { ...dropdown, scheme }),
    ];
  }),
  looks(card, "border-top-width", "0px", undefined, dropdown),
  looks(card, "border-top-left-radius", "1.5rem", undefined, dropdown),
  looks(card, "padding-top", "16px", undefined, dropdown),
  looks(card, "transition-duration", "150ms", undefined, dropdown),
  looks(card, "transition-duration", "0s", undefined, {
    ...dropdown,
    media: { reducedMotion: true },
  }),
];
