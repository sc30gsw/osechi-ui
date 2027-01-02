import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const colorInputFixtures = {
  ColorInput: {
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      bottomSection: true,
      description: true,
      eyeDropperIcon: true,
      error: "flag",
      label: true,
      leftSection: true,
      rightSection: true,
      success: "flag",
    },
    props: {
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      leftSection: undefined,
      rightSection: "R",
      eyeDropperIcon: "+",
      bottomSection: "B",
    },
    elementPropsMissingFromServerMarkup: ["eyeDropperIcon"],
    hiddenBy: { success: "error" },
    partsMissingFromServerMarkup: [
      "dropdown",
      "eyeDropperButton",
      "eyeDropperIcon",
      "preview",
      "body",
      "sliders",
      "slider",
      "sliderOverlay",
      "thumb",
      "saturation",
      "saturationOverlay",
      "swatches",
      "swatch",
    ],
    drawnBy: { colorPreview: "ColorSwatch" },
    keptStylesOutsideParts: {
      "osechi-ColorSwatch-colorOverlay": {
        "--osechic-swatch-color": "#fff",
        "background-color": "var(--osechic-swatch-color)",
      },
    },
    controlPart: "input",
    wraps: "InputBase",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof colorInputFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
