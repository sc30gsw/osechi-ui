import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const colorSwatchFixtures = {
  ColorSwatch: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { color: "#ff00ff", children: "Content" },
    keptOff: { withShadow: true },
    keptPartStyles: {
      colorOverlay: {
        "--osechic-swatch-color": "#ff00ff",
        "background-color": "var(--osechic-swatch-color)",
      },
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof colorSwatchFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
