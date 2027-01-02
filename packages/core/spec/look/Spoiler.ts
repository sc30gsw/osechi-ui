import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, Props } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const spoiler = (props: Props = {}) =>
  unbuilt("Spoiler", { maxHeight: 40, showLabel: "Show more", hideLabel: "Show less", ...props }, [
    unbuilt("Box", { h: 120 }, "Content"),
  ]);

const content = (
  property: LookProperty,
  value: string,
  props: Props = {},
  options: Partial<LookEntry> = {},
): LookEntry =>
  looks(spoiler(props), property, value, undefined, { at: { part: "content" }, ...options });

const control = (
  property: LookProperty,
  value: string,
  options: Partial<LookEntry> = {},
): LookEntry =>
  looks(spoiler(), property, value, undefined, { at: { part: "control" }, ...options });

export const spoilerLook: LookSpec = [
  content("overflow", "hidden"),
  content("height", "40px"),
  content("transition-property", "max-height"),
  content("transition-duration", "200ms"),
  content("transition-timing-function", "ease"),
  content("transition-property", "none", {}, { media: { reducedMotion: true } }),
  control("height", "24px"),
  control("font-weight", "500"),
  control("text-decoration-line", "underline"),
  ...schemes.map((scheme) => control("color", visualReference[scheme].foreground, { scheme })),
];
