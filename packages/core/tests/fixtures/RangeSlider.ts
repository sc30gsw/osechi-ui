import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const rangeSliderFixtures = {
  RangeSlider: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    outOfAnAgentsReach: "a slider",
    polymorphic: false,
    elementProps: { label: "removable", thumbChildren: true },
    partsShowingEachProp: 2,
    namesAPart: ["aria-label", "aria-labelledby", "aria-describedby"],
    behaviourWrites: {
      bar: ["--slider-bar-offset", "--slider-bar-width"],
      thumb: ["--slider-thumb-offset"],
      markWrapper: ["--mark-offset"],
    },
    props: {
      label: "Quiet",
      labelAlwaysOn: true,
      marks: [{ value: 0, label: "Off" }],
      thumbChildren: "♪",
      thumbLabel: "Price",
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof rangeSliderFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
