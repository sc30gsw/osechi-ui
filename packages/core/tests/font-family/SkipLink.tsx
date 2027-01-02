import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { SkipLink } = library;

const reads = {
  SkipLink: [["root", theToken, byTestId("SkipLink")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const skipLinkFontFamily: FontFamilySection = {
  markup: () => (
    <SkipLink target="content" data-testid="SkipLink">
      Skip to the content
    </SkipLink>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
