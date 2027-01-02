import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const gridFixtures = {
  Grid: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: {
      type: "container",
      breakpoints: { xs: "20em", sm: "30em", md: "40em", lg: "50em", xl: "60em" },
      gap: { base: "xs", md: "xl" },
      children: "Content",
    },
    keptOff: { columns: 6, grow: true },
  },
  GridCol: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { span: { base: 12, md: 6 }, children: "Content" },
    keptOff: { offset: 1 },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof gridFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
