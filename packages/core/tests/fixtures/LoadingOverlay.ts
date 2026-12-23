import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const loadingOverlayFixtures = {
  LoadingOverlay: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { visible: true },
    drawings: [{ visible: true }],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof loadingOverlayFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
