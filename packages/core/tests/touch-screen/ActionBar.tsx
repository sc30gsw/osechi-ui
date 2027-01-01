import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { ActionBar } = library;

export const actionBarTouch: TouchCases = {
  "ActionBar.CloseButton": {
    view: () => (
      <ActionBar opened withinPortal={false}>
        <ActionBar.CloseButton />
      </ActionBar>
    ),
  },
};
