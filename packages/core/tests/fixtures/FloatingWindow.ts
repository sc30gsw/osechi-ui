import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const floatingWindowFixtures = {
  FloatingWindow: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { withinPortal: false, children: "Content" },
    wraps: "Paper",
    keptStyle: { "box-sizing": "border-box" },
  },
  FloatingWindowResizeHandle: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Grip" },
    carrier: "FloatingWindow",
    carrierProps: { withinPortal: false },
    keptStyle: { "touch-action": "none" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof floatingWindowFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
