import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const dialogFixtures = {
  Dialog: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: {
      opened: true,
      withinPortal: false,
      transitionProps: { duration: 0 },
      withCloseButton: true,
      children: "Content",
    },
    rendersWith: ["opened"],
    carrier: "Affix",
    carrierProps: { withinPortal: false },
    wraps: "Paper",
    drawnBy: { closeButton: "CloseButton" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof dialogFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
