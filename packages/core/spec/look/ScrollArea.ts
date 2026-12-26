import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, scrollbarReference, visualReference } from "#/spec/look/reference.ts";

const area = (props: PropsOf<"ScrollArea"> = {}) =>
  fixture("ScrollArea", { type: "always", scrollbars: "y", ...props }, "Content");

const thumb = { at: { part: "thumb" } } as const;
const scrollbar = { at: { part: "scrollbar" } } as const;

export const scrollAreaLook: LookSpec = [
  ...schemes.map((scheme) =>
    looks(
      area(),
      "background-color",
      `color-mix(in oklch, ${visualReference[scheme].foreground} ${scrollbarReference.thumb}%, transparent)`,
      undefined,
      { ...thumb, scheme },
    ),
  ),
  looks(area(), "border-top-left-radius", "0.75rem", undefined, thumb),
  looks(area(), "background-color", "transparent", undefined, scrollbar),
  looks(area(), "width", "0.75rem", undefined, scrollbar),
  looks(area(), "opacity", "1", undefined, scrollbar),
  looks(area({ type: "hover" }), "opacity", "0", undefined, scrollbar),
  looks(area(), "transition-property", "opacity", undefined, scrollbar),
  looks(area(), "transition-property", "none", undefined, {
    ...scrollbar,
    media: { reducedMotion: true },
  }),
];
