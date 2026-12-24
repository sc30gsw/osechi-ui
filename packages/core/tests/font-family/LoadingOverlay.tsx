import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { LoadingOverlay } = library;

const reads = {
  LoadingOverlay: [["root", theApps, byTestId("LoadingOverlay")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const loadingOverlayFontFamily: FontFamilySection = {
  markup: () => <LoadingOverlay visible data-testid="LoadingOverlay" />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
