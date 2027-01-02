import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const badgeFixtures = {
  Badge: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true, leftSection: true, rightSection: true },
    props: { children: "New", leftSection: "L", rightSection: "R" },
    keptOff: { circle: true, radius: "sm", fullWidth: true },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof badgeFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
