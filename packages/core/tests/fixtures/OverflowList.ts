import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const overflowListFixtures = {
  OverflowList: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    rendersWith: ["data", "renderItem", "renderOverflow"],
    props: {
      data: ["Tea", "Rice"],
      renderItem: (item) => String(item),
      renderOverflow: (items) => `+${items.length}`,
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof overflowListFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
