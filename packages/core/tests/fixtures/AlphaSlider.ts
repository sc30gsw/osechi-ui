import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const alphaSliderFixtures = {
  AlphaSlider: {
    outOfAnAgentsReach: "a slider",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    placedFromTheLeft: ["thumb"],
    behaviourWrites: {
      sliderOverlay: [
        "--color-slider-image",
        "--color-slider-line",
        "--color-slider-tile",
        "--osechic-slider-color",
      ],
      thumb: ["--color-slider-at"],
    },
    props: { value: 0.4, color: "#ff00ff" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof alphaSliderFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
