import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const hueSliderFixtures = {
  HueSlider: {
    outOfAnAgentsReach: "a slider",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    placedFromTheLeft: ["thumb"],
    behaviourWrites: {
      sliderOverlay: ["--color-slider-image", "--color-slider-line"],
      thumb: ["--color-slider-at", "background-color"],
    },
    props: { value: 120 },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof hueSliderFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
