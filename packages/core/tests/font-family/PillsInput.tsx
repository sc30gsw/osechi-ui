import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { PillsInput } = library;

const reads = {
  PillsInput: [
    ["frame", theToken, byTestId("PillsInput")],
    ["label", theToken, (host) => host.querySelector('label[for="pills-field"]')],
  ],
  PillsInputField: [["root", theToken, byTestId("PillsInput.Field")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const pillsInputFontFamily: FontFamilySection = {
  markup: () => (
    <PillsInput data-testid="PillsInput" label="Fruits" id="pills-field">
      <PillsInput.Field data-testid="PillsInput.Field" />
    </PillsInput>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
