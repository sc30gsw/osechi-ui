import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theMonospaceToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Kbd } = library;

const reads = {
  Kbd: [["root", theMonospaceToken, byTestId("Kbd")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const kbdFontFamily: FontFamilySection = {
  markup: () => <Kbd data-testid="Kbd">Enter</Kbd>,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
