import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const scrollerFixtures = {
  Scroller: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    containerInsideRoot: true,
    drawnBy: { chevron: "AccordionChevron" },
    elementProps: { children: true, endControlIcon: true, startControlIcon: true },
    props: {
      children: "Content",
      controlSize: "xl",
      endControlIcon: undefined,
      startControlIcon: "<",
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof scrollerFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
