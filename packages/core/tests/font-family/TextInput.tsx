import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { InputBase, TextInput } = library;

const labelOf = (id: string) => (host: Element) =>
  byTestId(id)(host)?.closest("div:has(> label)")?.querySelector("label") ?? null;

const reads = {
  InputBase: [
    ["control", theToken, byTestId("InputBase")],
    ["label", theToken, labelOf("InputBase")],
  ],
  TextInput: [
    ["control", theToken, byTestId("TextInput")],
    ["label", theToken, labelOf("TextInput")],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const textInputFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <InputBase data-testid="InputBase" label="Street" />
      <TextInput data-testid="TextInput" label="Name" />
    </>
  ),
  reads,
  throughTheRoot: [
    {
      name: "TextInput",
      markup: (props) => <TextInput {...props} label="Name" />,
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
