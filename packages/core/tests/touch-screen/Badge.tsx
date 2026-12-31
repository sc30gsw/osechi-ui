import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Badge } = library;

export const badgeTouch: TouchCases = {
  "Badge that is a button": { view: () => <Badge component="button">New</Badge> },
};
