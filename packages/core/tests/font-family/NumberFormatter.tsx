import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { NumberFormatter } = library;

const reads = {
  NumberFormatter: [["root", theApps, byTestId("NumberFormatter")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const numberFormatterFontFamily: FontFamilySection = {
  markup: () => <NumberFormatter data-testid="NumberFormatter" value={1234} />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
