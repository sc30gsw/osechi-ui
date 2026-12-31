import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { PhoneInput } = library;

const reads = {
  PhoneInput: [
    ["control", theToken, byTestId("PhoneInput")],
    [
      "label",
      theToken,
      (host) =>
        byTestId("PhoneInput")(host)?.closest("div:has(> label)")?.querySelector("label") ?? null,
    ],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const phoneInputFontFamily: FontFamilySection = {
  markup: () => <PhoneInput data-testid="PhoneInput" label="Phone" />,
  reads,
  throughTheRoot: [
    {
      name: "PhoneInput",
      markup: (props) => <PhoneInput {...props} label="Phone" />,
      parts: [["label", "label"]],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
