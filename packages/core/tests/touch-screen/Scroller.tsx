import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Scroller } = library;

export const scrollerTouch: TouchCases = {
  "control of a Scroller": { view: () => <Scroller showStartControl>Content</Scroller> },
};
