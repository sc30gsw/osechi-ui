import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Burger } = library;

export const burgerTouch: TouchCases = {
  "closed Burger": { view: () => <Burger aria-label="Menu" /> },
};
