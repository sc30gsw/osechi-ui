import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Affix } = library;

const reads = {
  Affix: [["root", theApps, byTestId("Affix")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const affixFontFamily: FontFamilySection = {
  markup: () => (
    <Affix withinPortal={false} data-testid="Affix">
      Affix
    </Affix>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
