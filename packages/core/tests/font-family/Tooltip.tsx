import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Tooltip } = library;

const reads = {
  Tooltip: [["root", theToken, byTestId("Tooltip")]],
  TooltipFloating: [["root", theToken, byTestId("TooltipFloating")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const tooltipFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Tooltip label="Tooltip" opened withinPortal={false} data-testid="Tooltip">
        <button type="button">Save</button>
      </Tooltip>
      <Tooltip.Floating
        label="Floating"
        defaultOpened
        withinPortal={false}
        data-testid="TooltipFloating"
      >
        <button type="button">Area</button>
      </Tooltip.Floating>
    </>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
