import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { SimpleGrid } = library;

const reads = {
  SimpleGrid: [["root", theApps, byTestId("SimpleGrid")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const simpleGridFontFamily: FontFamilySection = {
  markup: () => <SimpleGrid data-testid="SimpleGrid">Cell</SimpleGrid>,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
