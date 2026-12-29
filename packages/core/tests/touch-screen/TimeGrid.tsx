import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { TimeGrid } = library;

export const timeGridTouch: TouchCases = {
  "time of a TimeGrid": { view: () => <TimeGrid data={["10:00"]} /> },
  "chosen time of a TimeGrid": {
    view: () => <TimeGrid data={["10:00"]} defaultValue="10:00" />,
  },
};
