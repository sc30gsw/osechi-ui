import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const blockquoteFixtures = {
  Blockquote: {
    tag: "blockquote",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, icon: true, cite: true },
    props: { children: "Content", icon: "i", cite: "Source" },
    keptOff: { color: "blue", iconPosition: "start" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof blockquoteFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
