import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { SlideConfirm } = library;

const given = {
  label: "Slide to pay",
  hint: "Press again to pay",
  onConfirm: () => undefined,
} as const;

export const slideConfirmTouch: TouchCases = {
  SlideConfirm: { view: () => <SlideConfirm {...given} /> },
  "red SlideConfirm": { view: () => <SlideConfirm color="red" {...given} /> },
};
