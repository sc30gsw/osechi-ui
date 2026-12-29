import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Timer } = library;

const reads = {
  Timer: [["root", theToken, byTestId("Timer")]],
  TimerControl: [["root", theToken, byTestId("Timer.Control")]],
  TimerSegment: [["root", theToken, byTestId("Timer.Segment")]],
  TimerSeparator: [["root", theToken, byTestId("Timer.Separator")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const timerFontFamily: FontFamilySection = {
  markup: () => (
    <Timer data-testid="Timer" startMs={90_000}>
      <Timer.Segment data-testid="Timer.Segment" type="minutes" />
      <Timer.Separator data-testid="Timer.Separator" />
      <Timer.Control data-testid="Timer.Control" action="start">
        Start
      </Timer.Control>
    </Timer>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
