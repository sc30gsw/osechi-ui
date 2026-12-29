import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Timeline } = library;

const reads = {
  Timeline: [["root", theToken, byTestId("Timeline")]],
  TimelineItem: [["root", theToken, byTestId("Timeline.Item")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const timelineFontFamily: FontFamilySection = {
  markup: () => (
    <Timeline data-testid="Timeline">
      <Timeline.Item data-testid="Timeline.Item" title="Ordered">
        At nine
      </Timeline.Item>
    </Timeline>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
