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

const { Indicator } = library;

const reads = {
  Indicator: [
    ["root", theApps, byTestId("Indicator")],
    ["indicator", theToken, byTestId("Indicator-indicator")],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const indicatorFontFamily: FontFamilySection = {
  markup: () => (
    <Indicator
      data-testid="Indicator"
      label={3}
      attributes={{ indicator: { "data-testid": "Indicator-indicator" } }}
    >
      Inbox
    </Indicator>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
