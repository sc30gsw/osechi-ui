import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const rollingNumberFixtures = {
  RollingNumber: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    behaviourWrites: { digitColumn: ["--rn-digit-offset", "--rn-roll-from", "--rn-roll-to"] },
    elementProps: {},
    props: { value: 1234.5 },
    keptOff: {
      animationDuration: 100,
      decimalScale: 2,
      decimalSeparator: ",",
      fixedDecimalScale: true,
      prefix: "$",
      suffix: "%",
      tabularNumbers: true,
      thousandSeparator: ".",
      value: 1,
      withLiveRegion: true,
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof rollingNumberFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
