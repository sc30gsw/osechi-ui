import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theMonospaceToken,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { JsonInput } = library;

const reads = {
  JsonInput: [
    ["control", theMonospaceToken, byTestId("JsonInput")],
    [
      "label",
      theToken,
      (host) =>
        byTestId("JsonInput")(host)?.closest("div:has(> label)")?.querySelector("label") ?? null,
    ],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const jsonInputFontFamily: FontFamilySection = {
  markup: () => <JsonInput data-testid="JsonInput" label="Settings" />,
  reads,
  throughTheRoot: [
    {
      name: "JsonInput",
      markup: (props) => <JsonInput {...props} label="Settings" />,
      parts: [["label", "label"]],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
