import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { ColorSchemeToggle, OsechiProvider } = library;

export const colorSchemeToggleTouch: TouchCases = {
  "a ColorSchemeToggle": {
    view: () => (
      <OsechiProvider>
        <ColorSchemeToggle aria-label="Dark mode" />
      </OsechiProvider>
    ),
  },
};
