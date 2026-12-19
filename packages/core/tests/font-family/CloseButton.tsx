import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { CloseButton } = library;

const reads = {
  CloseButton: [["root", theToken, byTestId("CloseButton")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const closeButtonFontFamily: FontFamilySection = {
  markup: () => <CloseButton data-testid="CloseButton" aria-label="Close" />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
