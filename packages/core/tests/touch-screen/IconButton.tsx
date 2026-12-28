import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { IconButton } = library;

export const iconButtonTouch: TouchCases = {
  "filled IconButton": { view: () => <IconButton aria-label="Save">S</IconButton> },
  "transparent IconButton": {
    view: () => (
      <IconButton aria-label="Save" variant="transparent">
        S
      </IconButton>
    ),
  },
};
