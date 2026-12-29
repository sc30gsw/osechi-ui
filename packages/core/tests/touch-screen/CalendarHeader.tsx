import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { CalendarHeader } = library;

export const calendarHeaderTouch: TouchCases = {
  "arrow of a CalendarHeader": {
    view: () => <CalendarHeader label="March 2026" hasNextLevel={false} withNext={false} />,
  },
  "label of a CalendarHeader": {
    view: () => <CalendarHeader label="March 2026" withPrevious={false} withNext={false} />,
  },
};
