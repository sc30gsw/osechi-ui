import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { UndoButton } = library;

export const undoButtonTouch: TouchCases = {
  "filled UndoButton": {
    view: () => (
      <UndoButton undoLabel="Undo" onAct={() => {}} onUndo={() => {}}>
        Archive
      </UndoButton>
    ),
  },
};
