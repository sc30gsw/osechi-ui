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

const { Spoiler } = library;

const reads = {
  Spoiler: [
    ["root", theApps, byTestId("Spoiler")],
    ["control", theToken, (host) => byTestId("Spoiler")(host)?.querySelector("button") ?? null],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const spoilerFontFamily: FontFamilySection = {
  markup: () => (
    <Spoiler data-testid="Spoiler" maxHeight={4} showLabel="Show more" hideLabel="Show less">
      Content
    </Spoiler>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
