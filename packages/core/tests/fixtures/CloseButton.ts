import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const closeButtonFixtures = {
  CloseButton: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true, icon: true },
    props: { children: "Close", icon: "X" },
    keptOff: { iconSize: 12 },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof closeButtonFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
