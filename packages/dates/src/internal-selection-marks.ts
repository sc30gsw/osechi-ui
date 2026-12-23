import { isSamePeriod, type Period } from "#/src/internal-periods.ts";
import { pickedStart } from "#/src/internal-selected-dates.ts";
import { type Selection } from "#/src/internal-selection.ts";
import { type DateStringValue } from "#/src/types.ts";

type DateMarks = {
  readonly selected: boolean;
  readonly inRange: boolean;
  readonly firstInRange: boolean;
  readonly lastInRange: boolean;
  readonly autofocus: boolean;
};

type WeekDayMarks = Omit<DateMarks, "autofocus"> & { readonly weekHovered: boolean };

const outsideRange = { inRange: false, firstInRange: false, lastInRange: false } as const;

function isBetween(
  date: DateStringValue,
  one: DateStringValue | null,
  other: DateStringValue | null,
): boolean {
  if (one === null || other === null) return false;
  return one < other ? one <= date && date <= other : other <= date && date <= one;
}

function isHoveredBeforeStart(selection: Selection): boolean {
  const start = pickedStart(selection.selected);
  return start !== null && selection.hovered !== null && selection.hovered < start;
}

export function dateMarks(selection: Selection, date: DateStringValue, period: Period): DateMarks {
  const isIn = (picked: DateStringValue | null | undefined) =>
    picked !== null && picked !== undefined && isSamePeriod(picked, date, period);
  switch (selection.selected.type) {
    case "default":
      return {
        ...outsideRange,
        selected: isIn(selection.selected.value),
        autofocus: isIn(selection.selected.value),
      };
    case "multiple":
      return {
        ...outsideRange,
        selected: selection.selected.value.some(isIn),
        autofocus: isIn(selection.selected.value[0]),
      };
    case "range":
      return {
        selected: selection.selected.value.some(isIn),
        inRange: isBetween(
          date,
          selection.selected.value[0],
          selection.selected.value[1] ?? selection.hovered,
        ),
        firstInRange: isIn(selection.selected.value[0]) && !isHoveredBeforeStart(selection),
        lastInRange: isIn(
          isHoveredBeforeStart(selection)
            ? selection.selected.value[0]
            : selection.selected.value[1],
        ),
        autofocus: isIn(selection.selected.value[0]),
      };
  }
}

export function weekDayMarks(
  selection: Selection,
  weekStart: DateStringValue,
  hoveredWeek: DateStringValue | null,
): WeekDayMarks {
  const { autofocus: _, ...marks } = dateMarks(selection, weekStart, "day");
  return { ...marks, weekHovered: hoveredWeek === weekStart };
}
