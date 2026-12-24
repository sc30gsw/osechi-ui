import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const scrollAreaFixtures = {
  ScrollArea: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content", type: "always" },
  },
  ScrollAreaAutosize: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content", type: "always" },
    wraps: "ScrollArea",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof scrollAreaFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
