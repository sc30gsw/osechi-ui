import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Toggle } = library;

export const toggleTouch: TouchCases = {
  "Toggle that is off": { view: () => <Toggle>Bold</Toggle> },
  "Toggle that is on": { view: () => <Toggle defaultActive>Bold</Toggle> },
};
