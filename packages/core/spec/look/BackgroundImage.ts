import { fixture, looks, radiusLengths, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const src = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

const backgroundImage = (props: Partial<Parameters<typeof fixture<"BackgroundImage">>[1]> = {}) =>
  fixture("BackgroundImage", { src, ...props }, "Content");

const focusable = unbuilt(
  "BackgroundImage",
  { component: "a", href: "#background-image", src },
  "Content",
);

export const backgroundImageLook: LookSpec = [
  looks(backgroundImage(), "border-top-left-radius", "0px"),
  looks(backgroundImage({ radius: "md" }), "border-top-left-radius", radiusLengths.md),
  looks(focusable, "transform", "scale(0.985)", undefined, { state: "pressed" }),
  looks(focusable, "transition-property", "none", undefined, { media: { reducedMotion: true } }),
  looks(focusable, "cursor", "pointer"),
  ...schemes.flatMap((scheme) => [
    looks(focusable, "outline-style", "solid", undefined, { scheme, state: "focus-visible" }),
    looks(focusable, "outline-width", statuses.focusRingWidth, undefined, {
      scheme,
      state: "focus-visible",
    }),
    looks(focusable, "outline-color", visualReference[scheme].accent, undefined, {
      scheme,
      state: "focus-visible",
    }),
  ]),
];
