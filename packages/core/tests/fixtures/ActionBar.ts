import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const actionBarFixtures = {
  ActionBar: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { announcement: true, children: true },
    props: {
      opened: true,
      withinPortal: false,
      transitionProps: { duration: 0 },
      announcement: "Selected",
      children: "Content",
    },
    rendersWith: ["opened"],
    drawnOutsideTheRoot: ["announcement"],
    carrier: "Affix",
    carrierProps: { withinPortal: false },
    wraps: "Paper",
    keptStyle: { "pointer-events": "auto" },
  },
  ActionBarCloseButton: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, icon: true },
    props: { icon: "x", children: "Content" },
    carrier: "Affix",
    carrierProps: { withinPortal: false },
    within: "ActionBar",
    wraps: "CloseButton",
  },
  ActionBarDivider: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Affix",
    carrierProps: { withinPortal: false },
    within: "ActionBar",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof actionBarFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
