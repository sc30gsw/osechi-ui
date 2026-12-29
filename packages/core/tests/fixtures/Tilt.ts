import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const tiltFixtures = {
  Tilt: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: undefined, withGlare: true },
    drawnBy: { layer: "TiltLayer" },
  },
  TiltLayer: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Tea" },
    carrier: "Tilt",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof tiltFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
