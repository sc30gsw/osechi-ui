import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const indicatorFixtures = {
  Indicator: {
    tag: "div",
    booleanAttribute: "hidden",
    stateMarks: [
      {
        props: { processing: true, withBorder: true },
        marks: ["data-processing", "data-with-border"],
      },
    ],
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, label: true },
    props: { children: "Content", label: "3" },
    keptOff: {
      position: "top-start",
      offset: 2,
      inline: true,
      withBorder: true,
      disabled: true,
      processing: true,
      maxValue: 9,
      showZero: true,
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof indicatorFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
