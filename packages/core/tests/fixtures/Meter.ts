import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const meterFixtures = {
  Meter: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { label: true },
    props: { value: 40, label: "Disk", withValue: true },
    keptOff: {
      value: 40,
      min: 0,
      max: 100,
      low: 20,
      high: 80,
      optimum: 0,
      withValue: true,
      format: String,
      transitionDuration: 100,
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof meterFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
