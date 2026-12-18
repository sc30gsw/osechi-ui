import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const unstyledButtonFixtures = {
  UnstyledButton: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Label" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof unstyledButtonFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
