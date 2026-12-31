import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const colorPickerFixtures = {
  ColorPicker: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    placedFromTheLeft: ["thumb"],
    drawnBy: { preview: "ColorSwatch", swatch: "ColorSwatch" },
    behaviourWrites: {
      saturationOverlay: ["--color-picker-hue"],
      sliderOverlay: [
        "--color-slider-image",
        "--color-slider-line",
        "--color-slider-tile",
        "--osechic-slider-color",
      ],
      swatch: ["--color-picker-swatch", "--color-picker-tick"],
      thumb: ["--color-slider-at", "--color-slider-down", "background-color"],
    },
    props: { format: "hexa", swatches: ["#ff00ff"], defaultValue: "#ff00ff" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof colorPickerFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
