import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const sliderFixtures = {
  Slider: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { label: true, thumbChildren: true },
    props: { labelAlwaysOn: true, marks: [{ value: 0, label: "Off" }], thumbLabel: "Volume" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof sliderFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
