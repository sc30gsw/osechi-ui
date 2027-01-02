import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const affixFixtures = {
  Affix: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { withinPortal: false, children: "Content" },
    keptOff: { position: { top: 1 }, portalProps: { reuseTargetNode: true }, withSafeArea: true },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof affixFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
