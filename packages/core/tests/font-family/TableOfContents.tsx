import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { TableOfContents } = library;

const reads = {
  TableOfContents: [["root", theToken, byTestId("TableOfContents")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const tableOfContentsFontFamily: FontFamilySection = {
  markup: () => (
    <TableOfContents
      data-testid="TableOfContents"
      initialData={[{ depth: 1, value: "Guide", id: "guide" }]}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
