import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookFixture, LookProperty, LookSpec, Props } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const tour = (props: Props = {}): LookFixture =>
  unbuilt(
    "Tour",
    {
      active: true,
      transitionProps: { duration: 0 },
      withinPortal: false,
      withScrollIntoView: false,
      ...props,
    },
    [unbuilt("Tour.Step", { target: "body", title: "First" }, "The first body.")],
  );

const atPart = (part: string, property: LookProperty, value: string) =>
  looks(tour(), property, value, undefined, { at: { part } });

export const tourLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const { border, overlay, foreground, muted, overlayShadow } = visualReference[scheme];
    const inScheme = (part: string, property: LookProperty, value: string) =>
      looks(tour(), property, value, undefined, { at: { part }, scheme });
    return [
      inScheme("overlay", "stroke", scheme === "dark" ? border : "transparent"),
      inScheme("tooltip", "background-color", overlay),
      inScheme("tooltip", "box-shadow", overlayShadow),
      inScheme("title", "color", foreground),
      inScheme("body", "color", muted),
      inScheme("stepCounter", "color", muted),
      inScheme("closeButton", "background-color", "transparent"),
    ];
  }),
  atPart("tooltip", "border-top-left-radius", "1.5rem"),
  atPart("tooltip", "padding-top", "1rem"),
  atPart("title", "font-size", "1rem"),
  atPart("title", "font-weight", "500"),
  atPart("title", "line-height", "1.5rem"),
  atPart("body", "font-size", "0.875rem"),
  atPart("body", "line-height", "1.25rem"),
  atPart("stepCounter", "font-size", "0.875rem"),
  looks(tour({ mode: "beacon" }), "width", "0.75rem", undefined, { at: { part: "beacon" } }),
  looks(
    tour({ mode: "beacon" }),
    "box-shadow",
    `0 0 0 0.125rem ${visualReference.light.background}`,
    undefined,
    { at: { part: "beacon" } },
  ),
  looks(tour({ mode: "beacon" }), "animation-duration", "1.5s", undefined, {
    at: { part: "beaconPulse" },
  }),
  looks(tour({ mode: "beacon" }), "animation-name", "none", undefined, {
    at: { part: "beaconPulse" },
    media: { reducedMotion: true },
  }),
];
