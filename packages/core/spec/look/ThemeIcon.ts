import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { GapItem, LookProperty, LookSpec, Props } from "#/spec/format.ts";
import { functionalReference, mix, schemes, visualReference } from "#/spec/look/reference.ts";

const icon = (props: Props = {}) => unbuilt("ThemeIcon", props, "i");

const inEachScheme = schemes.flatMap((scheme) => {
  const tokens = visualReference[scheme];
  const { defaultGradient } = functionalReference;
  const softText = mix(
    tokens.accent,
    tokens.softForeground[0],
    tokens.foreground,
    tokens.softForeground[1],
  );
  const inVariant = (variant: string, property: LookProperty, value: string, until?: GapItem) =>
    looks(icon({ variant }), property, value, until, { scheme });
  return [
    looks(icon(), "background-color", tokens.accent, undefined, { scheme }),
    looks(icon(), "color", tokens.accentForeground, undefined, { scheme }),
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
    inVariant(
      "gradient",
      "background-image",
      `linear-gradient(${defaultGradient.deg}, ${defaultGradient.from}, ${defaultGradient.to})`,
    ),
    inVariant("gradient", "color", tokens.accentForeground),
  ];
});

export const themeIconLook: LookSpec = [
  ...inEachScheme,
  looks(icon(), "width", "1.75rem"),
  looks(icon(), "height", "1.75rem"),
  looks(icon(), "border-top-left-radius", "0.5rem"),
];
