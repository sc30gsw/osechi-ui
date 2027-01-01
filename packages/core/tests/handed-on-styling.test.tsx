import { expect, test } from "vite-plus/test";
import { renderBuiltUnder } from "#/tests/built-library.ts";
import { fixtures } from "#/tests/fixtures.ts";

const daysOfTheTable = 42;
const asksOfAPlainDay = 4;
const wrapping = "DatePicker";

function timesAsked(form: "classes" | "styles"): number {
  let asked = 0;
  const theme = {
    components: {
      [wrapping]: {
        [form]: () => {
          asked += 1;
          return {};
        },
      },
    },
  };
  renderBuiltUnder(theme, wrapping, fixtures[wrapping].props, undefined);
  return asked;
}

test.for(["classes", "styles"] as const)(
  "a component that wraps another asks the theme's %s once for each part, and not again for each day",
  (form) => {
    const asked = timesAsked(form);

    expect(asked).toBeGreaterThan(0);
    expect(asked).toBeLessThan(daysOfTheTable * asksOfAPlainDay);
  },
);
