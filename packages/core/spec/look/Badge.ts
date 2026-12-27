import { fixture, looks, unbuilt } from "#/spec/fixtures.ts";
import type { GapItem, LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import {
  functionalReference,
  mix,
  schemes,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const badge = (props: PropsOf<"Badge"> = {}) => fixture("Badge", props, "New");

const inEachScheme = schemes.flatMap((scheme) => {
  const tokens = visualReference[scheme];
  const { defaultGradient } = functionalReference;
  const softText = mix(
    tokens.accent,
    tokens.softForeground[0],
    tokens.foreground,
    tokens.softForeground[1],
  );
  const inVariant = (
    variant: PropsOf<"Badge">["variant"],
    property: LookProperty,
    value: string,
    until?: GapItem,
  ) => ({
    ...looks(badge({ variant }), property, value, until, { scheme }),
    requires: { attribute: "data-variant", value: String(variant) },
  });
  return [
    inVariant("filled", "background-color", tokens.accent),
    inVariant("filled", "color", tokens.accentForeground),
    inVariant("light", "background-color", mix(tokens.accent, tokens.soft, "transparent")),
    inVariant("light", "color", softText),
    inVariant("transparent", "background-color", "transparent"),
    inVariant("transparent", "color", softText),
    inVariant("outline", "background-color", "transparent"),
    inVariant("outline", "color", tokens.accent, "Button 22"),
    inVariant("outline", "border-top-color", tokens.accent, "Button 22"),
    inVariant("white", "background-color", tokens.surface),
    inVariant("white", "color", tokens.accent, "Button 22"),
    inVariant("default", "background-color", tokens.neutral),
    inVariant("default", "color", tokens.neutralForeground),
    inVariant("default", "border-top-color", "transparent"),
    inVariant("dot", "background-color", tokens.neutral),
    inVariant("dot", "color", tokens.foreground),
    inVariant("dot", "border-top-color", "transparent"),
    inVariant(
      "gradient",
      "background-image",
      `linear-gradient(${defaultGradient.deg}, ${defaultGradient.from}, ${defaultGradient.to})`,
    ),
    inVariant("gradient", "color", tokens.accentForeground),
  ];
});

const link = unbuilt("Badge", { component: "a", href: "#badge" }, "New");

const focused = schemes.flatMap((scheme) =>
  (
    [
      ["outline-style", "solid"],
      ["outline-width", statuses.focusRingWidth],
      ["outline-offset", statuses.focusRingOffset],
      ["outline-color", visualReference[scheme].accent],
    ] as const
  ).map(([property, value]) =>
    looks(link, property, value, undefined, { scheme, state: "focus-visible" }),
  ),
);

const neutralLinks = (["default", "dot"] as const).map((variant) =>
  unbuilt("Badge", { component: "a", href: "#badge", variant }, "New"),
);

const pressed = schemes.flatMap((scheme) => {
  const { neutral, neutralForeground } = visualReference[scheme];
  const neutralHover = mix(neutral, 96, neutralForeground, 4);
  return neutralLinks.flatMap((neutralLink) =>
    (["hover", "pressed"] as const).map((state) =>
      looks(neutralLink, "background-color", neutralHover, undefined, { scheme, state }),
    ),
  );
});

export const badgeLook: LookSpec = [
  ...inEachScheme,
  ...focused,
  ...pressed,
  looks(link, "outline-style", "none"),
  looks(link, "transform", statuses.pressedScale, undefined, { state: "pressed" }),
  looks(link, "transition-property", "none", undefined, { media: { reducedMotion: true } }),
  looks(link, "cursor", "pointer"),
  looks(badge(), "height", "1.5rem"),
  looks(badge({ size: "xs" }), "height", "1rem"),
  looks(badge({ size: "sm" }), "height", "1.25rem"),
  looks(badge({ size: "md" }), "height", "1.5rem"),
  looks(badge({ size: "lg" }), "height", "1.75rem"),
  looks(badge({ size: "xl" }), "height", "2rem"),
  looks(badge({ size: "sm" }), "padding-inline-start", "0.25rem"),
  looks(badge(), "padding-inline-start", "0.5rem"),
  looks(badge({ size: "lg" }), "padding-inline-start", "0.75rem"),
  looks(badge({ size: "sm" }), "font-size", "0.75rem"),
  looks(badge(), "font-size", "0.75rem"),
  looks(badge({ size: "lg" }), "font-size", "0.875rem"),
  looks(badge(), "font-weight", "500"),
  looks(badge(), "border-top-left-radius", "9999px"),
  looks(badge(), "cursor", "default"),
  {
    fixture: badge(),
    at: { part: "label" },
    property: "padding-inline-start",
    value: "0.125rem",
    status: "holds",
  },
];
