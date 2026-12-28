import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { ThemeIcon } = library;

const reads = {
  ThemeIcon: [["root", theApps, byTestId("ThemeIcon")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const themeIconFontFamily: FontFamilySection = {
  markup: () => <ThemeIcon data-testid="ThemeIcon">i</ThemeIcon>,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
