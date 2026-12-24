import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  inside,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Divider } = library;

const reads = {
  Divider: [
    ["root", theApps, byTestId("Divider")],
    ["label", theToken, inside("Divider", "span")],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const dividerFontFamily: FontFamilySection = {
  markup: () => <Divider data-testid="Divider" label="Or" />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
