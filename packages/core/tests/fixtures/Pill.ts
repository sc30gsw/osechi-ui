import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const pillFixtures = {
  Pill: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Pill", withRemoveButton: true },
    drawnBy: { remove: "CloseButton" },
  },
  PillGroup: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Group" },
    standalone: true,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof pillFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
