import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const navLinkFixtures = {
  NavLink: {
    tag: "button",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: {
      children: true,
      description: true,
      label: true,
      leftSection: true,
      rightSection: true,
    },
    props: {
      children: "Nested links",
      defaultOpened: true,
      description: "Monthly",
      label: "Reports",
      leftSection: "L",
      rightSection: undefined,
    },
    hiddenBy: { rightSection: "children" },
    wraps: "UnstyledButton",
    drawnBy: { chevron: "AccordionChevron", collapse: "Collapse" },
    behaviourWrites: { collapse: ["--nl-offset"] },
    followedBy: "collapse",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof navLinkFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
