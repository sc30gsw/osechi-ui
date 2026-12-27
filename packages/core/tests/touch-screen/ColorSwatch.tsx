import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { ColorSwatch } = library;

export const colorSwatchTouch: TouchCases = {
  "ColorSwatch that is a button": {
    view: () => <ColorSwatch component="button" aria-label="Red" color="red" />,
  },
};
