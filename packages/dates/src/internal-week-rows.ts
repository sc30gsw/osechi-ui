import { type Accessor, createMemo } from "solid-js";
import type { WeekControls } from "#/src/internal-day-picker.tsx";
import { givenWeek } from "#/src/internal-given-controls.ts";
import type { GivenToDay } from "#/src/internal-shared-settings.ts";
import { createTabStop } from "#/src/internal-tab-stop.ts";
import type { DateStringValue } from "#/src/types.ts";

type WeekRowsInput = {
  readonly weeks: Accessor<readonly (readonly DateStringValue[])[]>;
  readonly days: Accessor<ReadonlyMap<DateStringValue, GivenToDay>>;
  readonly isOff: (date: DateStringValue) => boolean;
  readonly today: Accessor<string | undefined>;
};

type WeekRow = {
  readonly start: DateStringValue;
  readonly given: ReturnType<typeof givenWeek>;
  readonly mark: "selected" | "in-range" | undefined;
  readonly isHovered: boolean;
  readonly joinsPrevious: boolean;
  readonly joinsNext: boolean;
};

export function createWeekRows(controls: WeekControls, month: WeekRowsInput) {
  const given = createMemo(
    () => new Map(month.weeks().map((week) => [week[0], givenWeek(week, month.isOff, controls)])),
  );
  const isMarked = (week: readonly DateStringValue[], mark: "selected" | "inRange") =>
    week.some((date) => {
      const day = month.days().get(date);
      return Boolean(day?.[mark]) && !day?.disabled;
    });
  const rows = createMemo((): readonly WeekRow[] => {
    const inRange = month.weeks().map((week) => isMarked(week, "inRange"));
    return [...given()].map(([start, control], row) => {
      const isSelected = control.selected || isMarked(month.weeks()[row], "selected");
      const unselected = inRange[row] ? "in-range" : undefined;
      return {
        start,
        given: control,
        mark: isSelected ? "selected" : unselected,
        isHovered: controls.hovered() === start,
        joinsPrevious: inRange[row] && Boolean(inRange[row - 1]),
        joinsNext: inRange[row] && Boolean(inRange[row + 1]),
      };
    });
  });
  const tabStop = createTabStop({
    dates: () => [...given().keys()],
    controls: given,
    today: () => month.weeks().find((week) => week.some((date) => date === month.today()))?.[0],
    period: () => "day",
  });
  return { rows, tabStop };
}
