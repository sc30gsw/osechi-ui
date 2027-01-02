import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const chipFixtures = {
  Chip: {
    outOfAnAgentsReach: "a choice",
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Label", defaultChecked: true },
    controlPart: "input",
  },
  ChipGroup: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Chips" },
    standalone: true,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof chipFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
