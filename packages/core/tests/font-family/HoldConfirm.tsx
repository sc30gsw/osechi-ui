import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { HoldConfirm } = library;

const reads = {
  HoldConfirm: [["root", theToken, byTestId("HoldConfirm")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const holdConfirmFontFamily: FontFamilySection = {
  markup: () => (
    <HoldConfirm data-testid="HoldConfirm" hint="Hold to delete" onConfirm={() => undefined}>
      Delete
    </HoldConfirm>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
