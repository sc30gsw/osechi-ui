import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { CompareSlider } = library;

const reads = {
  CompareSlider: [["root", theApps, byTestId("CompareSlider")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const compareSliderFontFamily: FontFamilySection = {
  markup: () => <CompareSlider aria-label="Compare" before="Draft" data-testid="CompareSlider" />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
