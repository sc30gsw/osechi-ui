import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Rating } = library;

export const ratingTouch: TouchCases = {
  "star of a Rating": {
    view: () => <Rating aria-label="Tea" count={1} />,
    drawn: ".osechi-Rating-label",
    pressable: 'input[value="1"]',
    checksOnly: "look",
  },
};
