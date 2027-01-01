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
import { isHeld, isTypedInto, jumpOf } from "#/src/internal-arrows.ts";
import { inOnePress } from "#/src/internal-staged-value.ts";
import { defaultShownDate } from "#/src/internal-bounds.ts";
import {
  calendarAfter,
  type CalendarEvent,
  type CalendarRequest,
} from "#/src/internal-calendar.ts";
import { clampLevel, hasLevelAbove } from "#/src/internal-calendar-levels.ts";
import { createCalendarFocus } from "#/src/internal-calendar-focus.ts";
import { type CalendarLink, CalendarLinkContext } from "#/src/internal-calendar-link.tsx";
import { CalendarPages, calendarPagesDefaults } from "#/src/internal-calendar-pages.tsx";
import {
  calendarSettings,
  type CalendarSettings,
  createOwnCalendar,
} from "#/src/internal-calendar-settings.ts";
import {
  type HeaderPart,
  LevelCarrierContext,
  type MonthPart,
} from "#/src/internal-carrier-contexts.tsx";
import { createFirstToday } from "#/src/internal-today.ts";
import { toDateString } from "#/src/to-date-string.ts";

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
  CalendarSettings & {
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
    keep: [...calendarSettings, "children"],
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
  const own = createOwnCalendar(props);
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
    const held = untrack(controller);
    inOnePress(
      () => {
        if (nextDate !== undefined) held.setDate(nextDate);
        if (nextLevel !== undefined) held.setLevel(nextLevel);
      },
      {
        beforeTheFirstStepIsTold: () => {
          if (turned && nextDate !== undefined) {
            props[turnHandlers[turned.to][turned.period]]?.(nextDate);
          }
        },
      },
    );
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
  weekControl: stableClass("Calendar", "weekControl"),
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
