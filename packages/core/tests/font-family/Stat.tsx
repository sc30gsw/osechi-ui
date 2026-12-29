import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Stat } = library;

const reads = {
  Stat: [["root", theToken, byTestId("Stat")]],
  StatCountdown: [["root", theToken, byTestId("Stat.Countdown")]],
  StatDiff: [["root", theToken, byTestId("Stat.Diff")]],
  StatIcon: [["root", theToken, byTestId("Stat.Icon")]],
  StatLabel: [["root", theToken, byTestId("Stat.Label")]],
  StatValue: [["root", theToken, byTestId("Stat.Value")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const statFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Stat data-testid="Stat">
        <Stat.Icon data-testid="Stat.Icon">i</Stat.Icon>
        <Stat.Label data-testid="Stat.Label">Revenue</Stat.Label>
        <Stat.Value data-testid="Stat.Value">1,340.50</Stat.Value>
        <Stat.Diff data-testid="Stat.Diff" value={4.1} />
      </Stat>
      <Stat.Countdown data-testid="Stat.Countdown" label="Ends in" value={0} />
    </>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
