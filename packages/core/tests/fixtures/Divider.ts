import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const dividerFixtures = {
  Divider: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { label: true },
    props: { label: "Content" },
    keptOff: { labelPosition: "left", orientation: "vertical" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof dividerFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
