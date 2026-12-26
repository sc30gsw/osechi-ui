import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Pill } = library;

const reads = {
  Pill: [["root", theToken, byTestId("Pill")]],
  PillGroup: [["root", theApps, byTestId("Pill.Group")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const pillFontFamily: FontFamilySection = {
  markup: () => (
    <Pill.Group data-testid="Pill.Group">
      <Pill data-testid="Pill">Solid</Pill>
    </Pill.Group>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
