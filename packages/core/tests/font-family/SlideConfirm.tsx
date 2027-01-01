import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { SlideConfirm } = library;

const reads = {
  SlideConfirm: [["root", theToken, byTestId("SlideConfirm")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const slideConfirmFontFamily: FontFamilySection = {
  markup: () => (
    <SlideConfirm
      data-testid="SlideConfirm"
      label="Slide to pay"
      hint="Press again to pay"
      onConfirm={() => undefined}
    />
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
