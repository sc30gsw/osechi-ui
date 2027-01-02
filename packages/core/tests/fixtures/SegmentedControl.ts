import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const segmentedControlFixtures = {
  SegmentedControl: {
    outOfAnAgentsReach: "a choice",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    behaviourWrites: { indicator: ["height", "transform", "visibility", "width"] },
    props: { data: ["Day", "Week"] },
    rendersWith: ["data"],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof segmentedControlFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
