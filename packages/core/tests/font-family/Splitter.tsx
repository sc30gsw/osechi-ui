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

const { Splitter } = library;

const reads = {
  Splitter: [["root", theApps, byTestId("Splitter")]],
  SplitterPane: [["root", theToken, byTestId("Splitter.Pane")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const splitterFontFamily: FontFamilySection = {
  markup: () => (
    <Splitter data-testid="Splitter">
      <Splitter.Pane data-testid="Splitter.Pane" defaultSize={50}>
        Files
      </Splitter.Pane>
    </Splitter>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
