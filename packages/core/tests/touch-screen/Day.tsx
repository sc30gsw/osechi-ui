import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Day } = library;

export const dayTouch: TouchCases = {
  "day of a month": { view: () => <Day date="2026-01-15" />, checksOnly: "tap" },
};
