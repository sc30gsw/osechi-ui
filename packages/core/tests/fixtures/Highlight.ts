import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const highlightFixtures = {
  Highlight: {
    tag: "p",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Content", highlight: "Content" },
    keptOff: {
      accentInsensitive: true,
      caseInsensitive: true,
      color: "blue",
      highlightStyles: { opacity: 1 },
      wholeWord: true,
    },
    rendersWith: ["highlight"],
    wraps: "Text",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof highlightFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
