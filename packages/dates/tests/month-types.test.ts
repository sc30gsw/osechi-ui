import { expectTypeOf, test } from "vite-plus/test";
import type { MonthProps } from "#/src/Month.tsx";

type GetDayProps = NonNullable<MonthProps["getDayProps"]>;

test("getDayProps gives a day its props, but no tabindex, which the month decides", () => {
  expectTypeOf(() => ({ selected: true, "data-price": 12 })).toExtend<GetDayProps>();
  expectTypeOf(() => ({ tabindex: 0 })).not.toExtend<GetDayProps>();
});
