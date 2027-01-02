import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const angleSliderFixtures = {
  AngleSlider: {
    tag: "div",
    outOfAnAgentsReach: "a slider",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    namesAPart: ["aria-label", "aria-labelledby", "aria-describedby"],
    behaviourWrites: { thumb: ["--angle-slider-at"], mark: ["--angle"] },
    props: { marks: [{ value: 0, label: "N" }] },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof angleSliderFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
