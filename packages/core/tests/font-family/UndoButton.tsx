import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { UndoButton } = library;

const reads = {
  UndoButton: [["root", theToken, byTestId("UndoButton")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const undoButtonFontFamily: FontFamilySection = {
  markup: () => (
    <UndoButton data-testid="UndoButton" undoLabel="Undo" onAct={() => {}} onUndo={() => {}}>
      Archive
    </UndoButton>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
