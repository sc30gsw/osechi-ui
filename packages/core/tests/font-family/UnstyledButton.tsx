import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { UnstyledButton } = library;

const reads = {
  UnstyledButton: [["root", theApps, byTestId("UnstyledButton")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const unstyledButtonFontFamily: FontFamilySection = {
  markup: () => <UnstyledButton data-testid="UnstyledButton">Plain</UnstyledButton>,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
