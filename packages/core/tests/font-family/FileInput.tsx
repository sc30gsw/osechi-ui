import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { FileInput } = library;

const reads = {
  FileInput: [
    ["control", theToken, byTestId("FileInput")],
    ["placeholder", theToken, (host) => host.querySelector(".osechi-FileInput-placeholder")],
    ["label", theToken, (host) => host.querySelector('label[for="file-field"]')],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const fileInputFontFamily: FontFamilySection = {
  markup: () => (
    <FileInput data-testid="FileInput" label="Receipt" id="file-field" placeholder="Pick a file" />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
