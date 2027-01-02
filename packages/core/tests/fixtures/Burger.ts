import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const burgerFixtures = {
  Burger: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Menu" },
    keptOff: {
      closedState: "leftArrow",
      lineSize: 2,
      opened: true,
      transitionDuration: 100,
    },
    wraps: "UnstyledButton",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof burgerFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
