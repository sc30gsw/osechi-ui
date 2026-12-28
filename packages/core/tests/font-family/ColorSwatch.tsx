import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { ColorSwatch } = library;

const reads = {
  ColorSwatch: [["root", theApps, byTestId("ColorSwatch")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const colorSwatchFontFamily: FontFamilySection = {
  markup: () => (
    <ColorSwatch color="#ff00ff" data-testid="ColorSwatch">
      Swatch
    </ColorSwatch>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
