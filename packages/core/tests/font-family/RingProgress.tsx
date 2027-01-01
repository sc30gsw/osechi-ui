import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { RingProgress } = library;

const reads = {
  RingProgress: [["root", theApps, byTestId("RingProgress")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const ringProgressFontFamily: FontFamilySection = {
  markup: () => <RingProgress data-testid="RingProgress" label="Tea" sections={[]} />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
