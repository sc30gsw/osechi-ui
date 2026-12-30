import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { ColorWheel } = library;

const reads = {
  ColorWheel: [["root", theApps, byTestId("ColorWheel")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const colorWheelFontFamily: FontFamilySection = {
  markup: () => <ColorWheel data-testid="ColorWheel" aria-label="Hue" />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
