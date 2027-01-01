import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { ColorInput } = library;

const reads = {
  ColorInput: [["control", theToken, byTestId("ColorInput")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const colorInputFontFamily: FontFamilySection = {
  markup: () => <ColorInput data-testid="ColorInput" aria-label="City" />,
  reads,
  throughTheRoot: [
    {
      name: "ColorInput",
      markup: (props) => <ColorInput {...props} label="City" />,
      parts: [
        ["label", "label"],
        ["field", "input"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
