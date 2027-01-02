import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const toggleFixtures = {
  Toggle: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Bold" },
    keptOff: { active: true, size: "lg" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof toggleFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
