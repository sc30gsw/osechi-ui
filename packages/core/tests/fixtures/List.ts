import { createComponent, type JSX } from "@solidjs/web";
import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const itemWithIcon = (() =>
  createComponent(library.ListItem, { icon: "+", children: "Content" })) as unknown as JSX.Element;

export const listFixtures = {
  List: {
    tag: "ul",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: itemWithIcon },
  },
  ListItem: {
    tag: "li",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, icon: true },
    props: { children: "Content", icon: "+" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof listFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
