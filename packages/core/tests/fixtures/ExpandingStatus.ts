import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const expandingStatusFixtures = {
  ExpandingStatus: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content", size: "md", radius: "md" },
  },
  ExpandingStatusTarget: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "ExpandingStatus",
    ringDrawnBy: "ExpandingStatus",
    wraps: "UnstyledButton",
  },
  ExpandingStatusDetails: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "ExpandingStatus",
    carrierProps: { defaultOpened: true },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof expandingStatusFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
