import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const visuallyHiddenFixtures = {
  VisuallyHidden: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof visuallyHiddenFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
