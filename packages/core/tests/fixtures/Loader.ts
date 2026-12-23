import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const loaderFixtures = {
  Loader: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    drawings: [
      { type: "oval", children: undefined },
      { type: "bars", children: undefined },
      { type: "dots", children: undefined },
    ],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof loaderFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
