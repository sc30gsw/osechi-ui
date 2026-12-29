import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { MaskInput } = library;

const reads = {
  MaskInput: [
    ["control", theToken, byTestId("MaskInput")],
    [
      "label",
      theToken,
      (host) =>
        byTestId("MaskInput")(host)?.closest("div:has(> label)")?.querySelector("label") ?? null,
    ],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const maskInputFontFamily: FontFamilySection = {
  markup: () => <MaskInput data-testid="MaskInput" label="Code" mask="99" />,
  reads,
  throughTheRoot: [
    {
      name: "MaskInput",
      markup: (props) => <MaskInput {...props} label="Code" mask="99" />,
      parts: [["label", "label"]],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
