import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { VisuallyHidden } = library;

const reads = {
  VisuallyHidden: [["root", theApps, byTestId("VisuallyHidden")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const visuallyHiddenFontFamily: FontFamilySection = {
  markup: () => <VisuallyHidden data-testid="VisuallyHidden">Hidden label</VisuallyHidden>,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
