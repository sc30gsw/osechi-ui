import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Tilt } = library;

const reads = {
  Tilt: [["root", theApps, byTestId("Tilt")]],
  TiltLayer: [["root", theApps, byTestId("Tilt.Layer")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const tiltFontFamily: FontFamilySection = {
  markup: () => (
    <Tilt data-testid="Tilt">
      <Tilt.Layer data-testid="Tilt.Layer">Tea</Tilt.Layer>
    </Tilt>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
