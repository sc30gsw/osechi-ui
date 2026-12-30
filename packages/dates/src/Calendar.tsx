import type { JSX } from "@solidjs/web";
import {
  callHandler,
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  sizeMod,
  stableClass,
  useTheme,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { createEffect, createMemo, Show, untrack } from "solid-js";
import { type CalendarController, createCalendar } from "#/src/create-calendar.ts";
import { isHeld, isTypedInto, jumpOf } from "#/src/internal-arrows.ts";
import { defaultShownDate } from "#/src/internal-bounds.ts";
import {
  calendarAfter,
  type CalendarEvent,
  type CalendarRequest,
} from "#/src/internal-calendar.ts";
import { clampLevel, hasLevelAbove } from "#/src/internal-calendar-levels.ts";
import { createCalendarFocus } from "#/src/internal-calendar-focus.ts";
import { type CalendarLink, CalendarLinkContext } from "#/src/internal-calendar-link.tsx";
import {
  CalendarPages,
  calendarPagesDefaults,
  calendarPagesSettings,
  type CalendarPagesSettings,
} from "#/src/internal-calendar-pages.tsx";
import {
  type HeaderPart,
  LevelCarrierContext,
  type MonthPart,
} from "#/src/internal-carrier-contexts.tsx";
import { createFirstToday } from "#/src/internal-today.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { CalendarLevel, DateStringValue, DateValue } from "#/src/types.ts";

const styles = stylex.create({
  root: {},
  levelsGroup: {
    display: { default: "flex", "[data-full-width]": "grid" },
    gap: tokens["--osechi-spacing-md"],
    gridAutoColumns: { default: null, "[data-full-width]": "1fr" },
    gridAutoFlow: { default: null, "[data-full-width]": "column" },
    width: { default: null, "[data-full-width]": "100%" },
  },
  monthsList: {
    borderCollapse: "collapse",
    borderWidth: 0,
    width: { default: null, "[data-full-width]": "100%" },
  },
  monthsListRow: {},
  monthsListCell: {
    padding: { default: 0, "[data-with-spacing]": "0.03125rem" },
  },
  monthsListControl: {},
  yearsList: {
    borderCollapse: "collapse",
    borderWidth: 0,
    width: { default: null, "[data-full-width]": "100%" },
  },
  yearsListRow: {},
  yearsListCell: {
    padding: { default: 0, "[data-with-spacing]": "0.03125rem" },
  },
  yearsListControl: {},
});

export type CalendarProps = ElementProps<
  "div",
  typeof styles,
  CalendarPagesSettings & {
    /** Holds the date and the level outside, made by `createCalendar`. The calendar then ignores `date`, `defaultDate`, `onDateChange`, `level`, `defaultLevel` and `onLevelChange`. */
    controller?: CalendarController;
    /** What to show: the days of a month, the months of a year or the years of a decade. Giving it makes the level controlled: a press then only calls `onLevelChange`. */
    level?: CalendarLevel;
    /** What to show at first while `level` is not given, `month` unless given. */
    defaultLevel?: CalendarLevel;
    /** Called with the level to show when a label, a month or a year is pressed, or Y in the days. */
    onLevelChange?: (level: CalendarLevel) => void;
    /** The lowest level a press reaches. A month picked at `year` then stays there. */
    minLevel?: CalendarLevel;
    /** The highest level a press reaches. Its label is no button. */
    maxLevel?: CalendarLevel;
    /** A day of the first page shown. Giving it makes the page controlled: a turn then only calls `onDateChange`. */
    date?: DateValue;
    /** A day of the page shown at first while `date` is not given: without it today, or the nearest of `minDate` and `maxDate`. */
    defaultDate?: DateValue;
    /** Called with a day of the page to show, as `YYYY-MM-DD`. */
    onDateChange?: (date: DateStringValue) => void;
    /** How many pages the arrows turn, `numberOfColumns` unless given. */
    columnsToScroll?: number;
    /** Called with the first day of the month that is pressed, as `YYYY-MM-DD`. */
    onMonthSelect?: (date: DateStringValue) => void;
    /** Called with the first day of the year that is pressed, as `YYYY-MM-DD`. */
    onYearSelect?: (date: DateStringValue) => void;
    /** Called when the pointer enters a month, with its first day. */
    onMonthMouseEnter?: (event: MouseEvent, date: DateStringValue) => void;
    /** Called when the pointer enters a year, with its first day. */
    onYearMouseEnter?: (event: MouseEvent, date: DateStringValue) => void;
    /** Called with the new date when the days turn onward. */
    onNextMonth?: (date: DateStringValue) => void;
    /** Called with the new date when the days turn back. */
    onPreviousMonth?: (date: DateStringValue) => void;
    /** Called with the new date when the months turn onward, or Ctrl or Cmd with ArrowDown, or Shift with PageDown, turns the page. */
    onNextYear?: (date: DateStringValue) => void;
    /** Called with the new date when the months turn back, or Ctrl or Cmd with ArrowUp, or Shift with PageUp, turns the page. */
    onPreviousYear?: (date: DateStringValue) => void;
    /** Called with the new date when the years turn onward, or Ctrl or Cmd with Shift and ArrowDown turns the page. */
    onNextDecade?: (date: DateStringValue) => void;
    /** Called with the new date when the years turn back, or Ctrl or Cmd with Shift and ArrowUp turns the page. */
    onPreviousDecade?: (date: DateStringValue) => void;
    /** While focus is in the calendar, Ctrl or Cmd with ArrowUp and ArrowDown goes `columnsToScroll` years back and on, with Shift too as many times ten years, Shift with PageUp and PageDown a year from a day, and Y shows the months. */
    enableKeyboardNavigation?: boolean;
    /** Shows a `<select>` of the months and one of the years in place of the label. */
    withNativeLevelSelect?: boolean;
    /** The first and the last year to choose from. Without it they come from `minDate` and `maxDate`, or else from 100 years ago to 50 years from now. */
    yearsSelectRange?: readonly [number, number];
    /** Not taken: the pages are the content. */
    children?: never;
  },
  "calendarHeaderSelect" | HeaderPart | MonthPart
>;

const defaults = defaultsOf<CalendarProps>("Calendar")({
  ...calendarPagesDefaults,
  enableKeyboardNavigation: true,
  maxLevel: "decade",
  minLevel: "month",
});

const turnHandlers = {
  previous: { month: "onPreviousMonth", year: "onPreviousYear", decade: "onPreviousDecade" },
  next: { month: "onNextMonth", year: "onNextYear", decade: "onNextDecade" },
} as const;

export function Calendar(rawProps: CalendarProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const { root, part } = createParts("Calendar", styles, props, {
    drawnByComponents: ["monthsListControl", "yearsListControl"],
    keep: [
      ...calendarPagesSettings,
      "controller",
      "level",
      "defaultLevel",
      "onLevelChange",
      "minLevel",
      "maxLevel",
      "date",
      "defaultDate",
      "onDateChange",
      "columnsToScroll",
      "onMonthSelect",
      "onYearSelect",
      "onMonthMouseEnter",
      "onYearMouseEnter",
      "onNextMonth",
      "onPreviousMonth",
      "onNextYear",
      "onPreviousYear",
      "onNextDecade",
      "onPreviousDecade",
      "enableKeyboardNavigation",
      "withNativeLevelSelect",
      "yearsSelectRange",
      "children",
    ],
    mod: () => [sizeMod(props.size), { calendar: true, fullWidth: props.fullWidth }],
  });
  const bounds = () => ({
    minDate: toDateString(props.minDate),
    maxDate: toDateString(props.maxDate),
  });
  const { today, mark } = createFirstToday();
  const firstDate = createMemo(() => {
    const day = today();
    return untrack(() => defaultShownDate(day, bounds()));
  });
  const own = createCalendar({
    date: () => props.date,
    get defaultDate() {
      return props.defaultDate;
    },
    get onDateChange() {
      return props.onDateChange;
    },
    level: () => props.level,
    get defaultLevel() {
      return props.defaultLevel;
    },
    get onLevelChange() {
      return props.onLevelChange;
    },
  });
  const controller = () => props.controller ?? own;
  createEffect(controller, (held) =>
    held.registerCalendar({
      get minLevel() {
        return props.minLevel;
      },
      get maxLevel() {
        return props.maxLevel;
      },
      get numberOfColumns() {
        return props.numberOfColumns;
      },
      get columnsToScroll() {
        return props.columnsToScroll;
      },
      get fallbackDate() {
        return firstDate();
      },
    }),
  );
  const level = createMemo(() =>
    clampLevel(controller().getLevel(), props.minLevel, props.maxLevel),
  );
  const date = createMemo(() => controller().getDate() || firstDate());

  const page = createMemo(() => ({ level: level(), date: date() }));
  const focus = createCalendarFocus(page, () => props.static);

  function ask({ level: nextLevel, date: nextDate, turned }: CalendarRequest) {
    if (turned && nextDate !== undefined) {
      props[turnHandlers[turned.to][turned.period]]?.(nextDate);
    }
    const held = untrack(controller);
    if (nextDate !== undefined) held.setDate(nextDate);
    if (nextLevel !== undefined) held.setLevel(nextLevel);
  }
  const take = (event: CalendarEvent) => {
    const request = calendarAfter({ level: level(), date: date() }, event, {
      ...bounds(),
      minLevel: props.minLevel,
      maxLevel: props.maxLevel,
      numberOfColumns: props.numberOfColumns,
      columnsToScroll: props.columnsToScroll,
    });
    ask(request);
    return request.picked;
  };

  const link: CalendarLink = {
    today,
    columnsToScroll: () => props.columnsToScroll,
    hasYearKeys: () => props.enableKeyboardNavigation,
    awaitFocus: focus.wait,
    show: ({ to, period, date: shown }) => {
      ask({ date: shown, turned: { to, period } });
    },
    pick: (picked) => {
      const period = take({ kind: "pick", date: picked });
      if (period === "month") props.onMonthSelect?.(picked);
      if (period === "year") props.onYearSelect?.(picked);
    },
    point: (event, pointed) =>
      level() === "year"
        ? props.onMonthMouseEnter?.(event, pointed)
        : props.onYearMouseEnter?.(event, pointed),
    choose: (chosen) => {
      ask({ date: chosen });
    },
    selects: () =>
      props.withNativeLevelSelect
        ? {
            yearsSelectRange: props.yearsSelectRange,
            isDisabled: controller().isDateReadOnly(),
          }
        : undefined,
  };
  let pressed: EventTarget | null = null;
  const stopHeldEnter = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    if (!event.repeat) pressed = event.target;
    else if (event.target !== pressed) event.preventDefault();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!props.enableKeyboardNavigation || props.static) return;
    if (event.defaultPrevented || event.altKey) return;
    const jump = jumpOf(event);
    if (jump !== undefined) {
      event.preventDefault();
      take(jump);
      return;
    }
    const isY = event.key.toLowerCase() === "y" && !isHeld(event) && !isTypedInto(event);
    if (!isY || level() !== "month" || !hasLevelAbove(level(), props.maxLevel)) return;
    event.preventDefault();
    take({ kind: "rise" });
  };

  return (
    <div
      {...root}
      data-first-today={mark()}
      ref={[focus.draw, untrack(() => root.ref) ?? []]}
      onFocusIn={(event) => {
        callHandler(props.onFocusIn, event);
        focus.enter();
      }}
      onFocusOut={(event) => {
        callHandler(props.onFocusOut, event);
        pressed = null;
        focus.leave();
      }}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        stopHeldEnter(event);
        onKeyDown(event);
      }}
    >
      <LevelCarrierContext value={carrierOf("Calendar", props, theme, { passesUnstyled: true })}>
        <CalendarLinkContext value={link}>
          <Show when={level()} keyed>
            {(shownLevel) => (
              <CalendarPages
                level={shownLevel}
                date={date()}
                settings={props}
                hasNextLevel={hasLevelAbove(shownLevel, props.maxLevel)}
                part={part}
                onTurn={(to) => take({ kind: "turn", to })}
                onRise={() => take({ kind: "rise" })}
              />
            )}
          </Show>
        </CalendarLinkContext>
      </LevelCarrierContext>
    </div>
  );
}

Calendar.classes = {
  root: stableClass("Calendar", "root"),
  levelsGroup: stableClass("Calendar", "levelsGroup"),
  calendarHeader: stableClass("Calendar", "calendarHeader"),
  calendarHeaderControl: stableClass("Calendar", "calendarHeaderControl"),
  calendarHeaderControlIcon: stableClass("Calendar", "calendarHeaderControlIcon"),
  calendarHeaderLevel: stableClass("Calendar", "calendarHeaderLevel"),
  calendarHeaderSelect: stableClass("Calendar", "calendarHeaderSelect"),
  month: stableClass("Calendar", "month"),
  weekdaysRow: stableClass("Calendar", "weekdaysRow"),
  weekday: stableClass("Calendar", "weekday"),
  monthThead: stableClass("Calendar", "monthThead"),
  monthTbody: stableClass("Calendar", "monthTbody"),
  monthRow: stableClass("Calendar", "monthRow"),
  monthCell: stableClass("Calendar", "monthCell"),
  weekNumber: stableClass("Calendar", "weekNumber"),
  day: stableClass("Calendar", "day"),
  monthsList: stableClass("Calendar", "monthsList"),
  monthsListRow: stableClass("Calendar", "monthsListRow"),
  monthsListCell: stableClass("Calendar", "monthsListCell"),
  monthsListControl: stableClass("Calendar", "monthsListControl"),
  yearsList: stableClass("Calendar", "yearsList"),
  yearsListRow: stableClass("Calendar", "yearsListRow"),
  yearsListCell: stableClass("Calendar", "yearsListCell"),
  yearsListControl: stableClass("Calendar", "yearsListControl"),
};
Calendar.extend = extend<CalendarProps>;
Calendar.withProps = withProps(Calendar);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    Calendar: CalendarProps;
  }
}
