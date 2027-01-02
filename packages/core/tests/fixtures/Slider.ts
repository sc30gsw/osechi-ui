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
    keptOff: {
      autoContrast: true,
      defaultValue: 1,
      disabled: true,
      domain: [0, 100],
      hiddenInputProps: {},
      inverted: true,
      labelTransitionProps: { duration: 1 },
      largeStep: 10,
      max: 100,
      min: 0,
      orientation: "horizontal",
      precision: 0,
      restrictToMarks: true,
      scale: (value) => value,
      showLabelOnHover: true,
      startPointValue: 1,
      step: 1,
      thumbProps: {},
      thumbValueText: "None",
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof sliderFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
