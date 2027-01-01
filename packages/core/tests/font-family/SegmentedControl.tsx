import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { SegmentedControl } = library;

const reads = {
  SegmentedControl: [["root", theToken, byTestId("SegmentedControl")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const segmentedControlFontFamily: FontFamilySection = {
  markup: () => <SegmentedControl data-testid="SegmentedControl" data={["Day", "Week"]} />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
