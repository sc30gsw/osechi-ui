import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const collapseFixtures = {
  Collapse: {
    tag: "div",
    booleanAttribute: "inert",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    keepsMotionUnstyled: true,
    props: { expanded: true, children: "Content" },
    keptOff: {
      orientation: "horizontal",
      transitionDuration: 100,
      animateOpacity: true,
      keepMounted: true,
      keepMountedMode: "activity",
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof collapseFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
