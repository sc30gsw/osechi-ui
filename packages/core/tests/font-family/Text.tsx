import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Text } = library;

const reads = {
  Text: [["root", theToken, byTestId("Text")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const textFontFamily: FontFamilySection = {
  markup: () => <Text data-testid="Text">Text</Text>,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
