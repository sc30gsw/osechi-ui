import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const semiCircleProgressFixtures = {
  SemiCircleProgress: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { label: true },
    props: { value: 40, label: "40%" },
    keptOff: {
      fillDirection: "right-to-left",
      labelPosition: "center",
      orientation: "down",
      thickness: 10,
      transitionDuration: 100,
      value: 40,
      withAria: true,
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof semiCircleProgressFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
