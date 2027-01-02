import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const compareSliderFixtures = {
  CompareSlider: {
    outOfAnAgentsReach: "a slider",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { after: true, before: true, handle: true },
    keptStyle: { "--compare-position": "50%", "--compare-transition-duration": "0ms" },
    drawings: [{ handle: "Grip" }],
    namesAPart: ["aria-label", "aria-labelledby", "aria-describedby", "aria-valuetext"],
    props: { after: "After", before: "Before", handle: "Grip" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof compareSliderFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
