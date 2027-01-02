import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const sliderFixtures = {
  Slider: {
    outOfAnAgentsReach: "a slider",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    paintsAColor: true,
    elementProps: { label: "removable", thumbChildren: true },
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
      thumbLabel: "Volume",
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof sliderFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
