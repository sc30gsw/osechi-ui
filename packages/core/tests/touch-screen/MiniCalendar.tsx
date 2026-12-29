import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { MiniCalendar } = library;

const both = (selector: string) => ({ drawn: selector, pressable: selector });
const day = both(".osechi-MiniCalendar-day");

export const miniCalendarTouch: TouchCases = {
  "arrow of a MiniCalendar": { view: () => <MiniCalendar />, ...both('[data-direction="next"]') },
  "day of a MiniCalendar": {
    view: () => <MiniCalendar date="2026-01-15" numberOfDays={1} />,
    ...day,
  },
  "selected day of a MiniCalendar": {
    view: () => <MiniCalendar value="2026-01-15" numberOfDays={1} />,
    ...day,
  },
};
