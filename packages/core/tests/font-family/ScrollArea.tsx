import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { ScrollArea, ScrollAreaAutosize } = library;

const reads = {
  ScrollArea: [["root", theApps, byTestId("ScrollArea")]],
  ScrollAreaAutosize: [["root", theApps, byTestId("ScrollAreaAutosize")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const scrollAreaFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <ScrollArea data-testid="ScrollArea">Release notes</ScrollArea>
      <ScrollAreaAutosize data-testid="ScrollAreaAutosize">Release notes</ScrollAreaAutosize>
    </>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
