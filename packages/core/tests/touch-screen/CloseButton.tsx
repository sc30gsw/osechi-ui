import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { CloseButton } = library;

export const closeButtonTouch: TouchCases = {
  "subtle CloseButton": { view: () => <CloseButton aria-label="Close" /> },
};
