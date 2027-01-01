import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { AlphaSlider } = library;

const reads = {
  AlphaSlider: [["root", theApps, byTestId("AlphaSlider")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const alphaSliderFontFamily: FontFamilySection = {
  markup: () => <AlphaSlider value={0.4} color="#ff00ff" data-testid="AlphaSlider" />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
