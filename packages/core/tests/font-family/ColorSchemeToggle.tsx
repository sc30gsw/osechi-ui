import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { ColorSchemeToggle, OsechiProvider } = library;

const reads = {
  ColorSchemeToggle: [["root", theToken, byTestId("ColorSchemeToggle")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const colorSchemeToggleFontFamily: FontFamilySection = {
  markup: () => (
    <OsechiProvider>
      <ColorSchemeToggle aria-label="Dark mode" data-testid="ColorSchemeToggle" />
    </OsechiProvider>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
