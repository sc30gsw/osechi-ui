import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const splitterFixtures = {
  Splitter: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: undefined },
    standalone: true,
    drawnBy: { handle: "Box" },
  },
  SplitterPane: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Files", defaultSize: 50 },
    carrier: "Splitter",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof splitterFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
