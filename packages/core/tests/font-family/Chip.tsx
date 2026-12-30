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

const { Chip } = library;

const reads = {
  Chip: [
    [
      "label",
      theToken,
      (host) => byTestId("Chip")(host)?.parentElement?.querySelector("label") ?? null,
    ],
  ],
  ChipGroup: [["root", theApps, byTestId("Chip.Group")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const chipFontFamily: FontFamilySection = {
  markup: () => (
    <Chip.Group data-testid="Chip.Group" aria-label="Drinks">
      <Chip data-testid="Chip">Tea</Chip>
    </Chip.Group>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
