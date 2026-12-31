import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { BackgroundImage } = library;

export const backgroundImageTouch: TouchCases = {
  "BackgroundImage that is a button": {
    view: () => (
      <BackgroundImage component="button" src="">
        Tour
      </BackgroundImage>
    ),
  },
};
