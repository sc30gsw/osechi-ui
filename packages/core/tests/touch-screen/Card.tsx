import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Card } = library;

export const cardTouch: TouchCases = {
  "Card that is a button": { view: () => <Card component="button">Tour</Card> },
};
