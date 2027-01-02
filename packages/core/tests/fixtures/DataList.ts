import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const dataListFixtures = {
  DataList: {
    tag: "dl",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: undefined },
    keptOff: { orientation: "vertical", withDivider: true },
    standalone: true,
  },
  DataListItem: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: undefined },
    carrier: "DataList",
  },
  DataListItemLabel: {
    tag: "dt",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Status" },
    carrier: "DataList",
  },
  DataListItemValue: {
    tag: "dd",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Paid" },
    carrier: "DataList",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof dataListFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
