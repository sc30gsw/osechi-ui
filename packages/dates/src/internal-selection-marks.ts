import { isSamePeriod, type Period } from "#/src/internal-periods.ts";
import { type Selection } from "#/src/internal-selection.ts";
import { toDateString } from "#/src/to-date-string.ts";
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

export function dateMarks(selection: Selection, date: DateStringValue, period: Period): DateMarks {
  const picked = [selection.selected.value]
    .flat()
    .map((each) => (each === null ? null : toDateString(each)));
  const [start = null, end = null] = picked;
  const isIn = (each: DateStringValue | null) => each !== null && isSamePeriod(each, date, period);
  const isHoveredBeforeStart =
    start !== null && selection.hovered !== null && selection.hovered < start;
  const rangeMarks = {
    inRange: isBetween(date, start, end ?? selection.hovered),
    firstInRange: isIn(start) && !isHoveredBeforeStart,
    lastInRange: isIn(isHoveredBeforeStart ? start : end),
  };
  return {
    ...(selection.selected.type === "range" ? rangeMarks : outsideRange),
    selected: picked.some(isIn),
    autofocus: isIn(start),
  };
}

export function weekDayMarks(
  selection: Selection,
  weekStart: DateStringValue,
  hoveredWeek: DateStringValue | null,
): WeekDayMarks {
  const { autofocus: _, ...marks } = dateMarks(selection, weekStart, "day");
  return { ...marks, weekHovered: hoveredWeek === weekStart };
}
