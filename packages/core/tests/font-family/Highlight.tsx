import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Highlight } = library;

const reads = {
  Highlight: [["root", theToken, byTestId("Highlight")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const highlightFontFamily: FontFamilySection = {
  markup: () => (
    <Highlight data-testid="Highlight" highlight="light">
      Highlight
    </Highlight>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
