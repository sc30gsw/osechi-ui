import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { SemiCircleProgress } = library;

const reads = {
  SemiCircleProgress: [["root", theApps, byTestId("SemiCircleProgress")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const semiCircleProgressFontFamily: FontFamilySection = {
  markup: () => (
    <SemiCircleProgress
      data-testid="SemiCircleProgress"
      value={40}
      label="40%"
      aria-label="Storage"
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
