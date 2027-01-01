import { directionOf, type FocusMove, type Placed } from "#/src/internal-arrows.ts";
import { comparePeriods, type DateBounds, isOutOfBounds } from "#/src/internal-bounds.ts";
import {
  jumpedDate,
  pageDates,
  pagesPerTurn,
  type ShownPages,
  type Turn,
  turnedDate,
  type YearJump,
} from "#/src/internal-pages.ts";
import {
  addPeriods,
  isSamePeriod,
  monthsBetween,
  monthsPerPeriod,
} from "#/src/internal-periods.ts";
import { endOfWeek, monthWeeks, startOfWeek, type WeekOptions } from "#/src/internal-weeks.ts";
import { type DateStringValue } from "#/src/types.ts";

type StepCommand = { readonly kind: "step"; readonly days: number };
type WeekEdgeCommand = { readonly kind: "week-edge"; readonly edge: "start" | "end" };
type PageCommand = {
  readonly kind: "page";
  readonly to: Turn;
  readonly period: "month" | "year";
};

export type DayCommand = StepCommand | WeekEdgeCommand | PageCommand | YearJump;

type DayKey = { readonly key: string; readonly isShift: boolean; readonly isRtl: boolean };

export type DayView = ShownPages &
  WeekOptions &
  DateBounds & {
    readonly controls: "days" | "weeks";
    readonly hideOutsideDates?: boolean;
    readonly isDisabled: (date: DateStringValue) => boolean;
    readonly canTurn: (turn: Turn) => boolean;
  };

const daysPerStep = { up: -7, down: 7, left: -1, right: 1 } as const;

export function weekCommandOf(key: string): StepCommand | undefined {
  if (key === "ArrowUp") return { kind: "step", days: daysPerStep.up };
  if (key === "ArrowDown") return { kind: "step", days: daysPerStep.down };
  return undefined;
}

export function dayCommandOf(pressed: DayKey): DayCommand | undefined {
  const direction = directionOf(pressed.key, pressed.isRtl);
  if (direction !== undefined) return { kind: "step", days: daysPerStep[direction] };
  const period = pressed.isShift ? "year" : "month";
  switch (pressed.key) {
    case "Home":
      return { kind: "week-edge", edge: "start" };
    case "End":
      return { kind: "week-edge", edge: "end" };
    case "PageUp":
      return { kind: "page", to: "previous", period };
    case "PageDown":
      return { kind: "page", to: "next", period };
    default:
      return undefined;
  }
}

type Grid = { readonly month?: DateStringValue; readonly dates: readonly DateStringValue[] };

const nowhere = -1;

function gridsAt(date: DateStringValue, view: DayView): readonly Grid[] {
  return pageDates(date, "month", view.numberOfColumns).map((month) => {
    const weeks = monthWeeks(month, view);
    if (view.controls === "weeks") return { dates: weeks.map(([first]) => first) };
    const dates = weeks.flat();
    return {
      month,
      dates: view.hideOutsideDates
        ? dates.filter((day) => isSamePeriod(day, month, "month"))
        : dates,
    };
  });
}

function columnOf(date: DateStringValue, grids: readonly Grid[]): number {
  const drawn = grids.map(({ dates }) => dates.includes(date));
  const inItsMonth = grids.findIndex(
    ({ month }, column) =>
      drawn[column] && month !== undefined && isSamePeriod(date, month, "month"),
  );
  return inItsMonth === nowhere ? drawn.indexOf(true) : inItsMonth;
}

function firstEnabled(
  start: DateStringValue,
  days: number,
  grids: readonly Grid[],
  isDisabled: DayView["isDisabled"],
): FocusMove {
  const column = columnOf(start, grids);
  if (column === nowhere || !isDisabled(start)) return { date: start, column };
  return firstEnabled(addPeriods(start, days, "day"), days, grids, isDisabled);
}

function step(from: DateStringValue, command: StepCommand, view: DayView): FocusMove | undefined {
  const next = addPeriods(from, command.days, "day");
  const reached = firstEnabled(next, command.days, gridsAt(view.date, view), view.isDisabled);
  if (reached.column !== nowhere) return reached;
  const to = command.days < 0 ? "previous" : "next";
  const edge = view.controls === "weeks" && command.days < 0 ? 6 : 0;
  if (!view.canTurn(to) || isOutOfBounds(addPeriods(reached.date, edge, "day"), "day", view)) {
    return undefined;
  }
  const showing = turnedDate(to, view, "month");
  const entered = firstEnabled(reached.date, command.days, gridsAt(showing, view), view.isDisabled);
  return entered.column === nowhere ? undefined : { ...entered, turn: { to, showing } };
}

function toWeekEdge(
  from: DateStringValue,
  command: WeekEdgeCommand,
  view: DayView,
): FocusMove | undefined {
  const grids = gridsAt(view.date, view);
  const [first, days] =
    command.edge === "start"
      ? [startOfWeek(from, view.firstDayOfWeek), 1]
      : [endOfWeek(from, view.firstDayOfWeek), -1];
  const week = Array.from({ length: 7 }, (_, day) => addPeriods(first, day * days, "day"));
  return week
    .slice(0, week.indexOf(from))
    .map((date) => ({ date, column: columnOf(date, grids) }))
    .find(({ date, column }) => column !== nowhere && !view.isDisabled(date));
}

function pagedDate(from: Placed, command: PageCommand, view: DayView): DateStringValue | undefined {
  const onward = pagesPerTurn[command.to];
  const page = addPeriods(view.date, from.column, "month");
  const signToPage = comparePeriods(page, from.date, "month");
  const months = signToPage + onward * monthsPerPeriod[command.period];
  const target = addPeriods(from.date, months, "month");
  for (let day = target; isSamePeriod(day, target, "month"); day = addPeriods(day, onward, "day")) {
    if (!view.isDisabled(day)) return day;
  }
  for (let day = target; day !== from.date; day = addPeriods(day, -onward, "day")) {
    if (!view.isDisabled(day)) return day;
  }
  return undefined;
}

function toPage(from: Placed, command: PageCommand, view: DayView): FocusMove | undefined {
  const date = pagedDate(from, command, view);
  if (date === undefined) return undefined;
  const columnAt = (shown: DateStringValue) =>
    pageDates(shown, "month", view.numberOfColumns).findIndex((month) =>
      isSamePeriod(date, month, "month"),
    );
  const column = columnAt(view.date);
  if (column !== nowhere) return { date, column };
  const onward = pagesPerTurn[command.to];
  if (comparePeriods(date, view.date, "month") * onward < 0) {
    return { date, column: columnOf(date, gridsAt(view.date, view)) };
  }
  if (!view.canTurn(command.to)) return undefined;
  const paged = addPeriods(view.date, onward, command.period);
  const showing = columnAt(paged) === nowhere ? date : paged;
  return { date, column: columnAt(showing), turn: { to: command.to, showing } };
}

const hasControl = (date: DateStringValue, view: DayView) =>
  view.controls === "days" || startOfWeek(date, view.firstDayOfWeek) === date;

function jump(from: Placed, command: YearJump, view: DayView): FocusMove | undefined {
  const showing = jumpedDate(view, command);
  if (showing === undefined) return undefined;
  const target = addPeriods(from.date, monthsBetween(view.date, showing), "month");
  const enabled = [1, -1].flatMap((days) => {
    for (let day = target; isSamePeriod(day, target, "month"); day = addPeriods(day, days, "day")) {
      if (hasControl(day, view) && !view.isDisabled(day)) return [day];
    }
    return [];
  });
  return { date: enabled[0] ?? target, column: from.column, turn: { to: command.to, showing } };
}

export function moveFromDay(
  from: Placed,
  command: DayCommand,
  view: DayView,
): FocusMove | undefined {
  switch (command.kind) {
    case "step":
      return step(from.date, command, view);
    case "week-edge":
      return toWeekEdge(from.date, command, view);
    case "page":
      return toPage(from, command, view);
    case "jump":
      return jump(from, command, view);
  }
}
