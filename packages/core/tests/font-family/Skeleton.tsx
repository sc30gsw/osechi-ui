import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Skeleton } = library;

const reads = {
  Skeleton: [["root", theApps, byTestId("Skeleton")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const skeletonFontFamily: FontFamilySection = {
  markup: () => <Skeleton data-testid="Skeleton">Covered text</Skeleton>,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
