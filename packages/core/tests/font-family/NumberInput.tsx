import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { NumberInput } = library;

const reads = {
  NumberInput: [
    ["control", theToken, byTestId("NumberInput")],
    [
      "label",
      theToken,
      (host) =>
        byTestId("NumberInput")(host)?.closest("div:has(> label)")?.querySelector("label") ?? null,
    ],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const numberInputFontFamily: FontFamilySection = {
  markup: () => <NumberInput data-testid="NumberInput" label="Price" />,
  reads,
  throughTheRoot: [
    {
      name: "NumberInput",
      markup: (props) => <NumberInput {...props} label="Price" />,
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
