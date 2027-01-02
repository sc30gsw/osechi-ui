import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { PasswordInput } = library;

const reads = {
  PasswordInput: [
    ["control", theToken, byTestId("PasswordInput")],
    [
      "label",
      theToken,
      (host) =>
        byTestId("PasswordInput")(host)?.closest("div:has(> label)")?.querySelector("label") ??
        null,
    ],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const passwordInputFontFamily: FontFamilySection = {
  markup: () => <PasswordInput data-testid="PasswordInput" label="Password" />,
  reads,
  throughTheRoot: [
    {
      name: "PasswordInput",
      markup: (props) => <PasswordInput {...props} label="Password" />,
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
