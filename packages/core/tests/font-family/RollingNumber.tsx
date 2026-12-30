import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { RollingNumber } = library;

const reads = {
  RollingNumber: [["root", theApps, byTestId("RollingNumber")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const rollingNumberFontFamily: FontFamilySection = {
  markup: () => <RollingNumber data-testid="RollingNumber" value={1234} />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
