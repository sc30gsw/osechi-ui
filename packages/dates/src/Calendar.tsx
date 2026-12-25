import type { JSX } from "@solidjs/web";
import {
  callHandler,
  carrierOf,
  createConsumerValue,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  pickProps,
  sizeMod,
  stableClass,
  useTheme,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import * as stylex from "@stylexjs/stylex";
import { createEffect, createMemo, createRenderEffect, Match, Switch, untrack } from "solid-js";
import { DecadeLevelGroup, type DecadeLevelGroupProps } from "#/src/DecadeLevelGroup.tsx";
import { defaultShownDate } from "#/src/internal-bounds.ts";
import {
  calendarAfter,
  type CalendarEvent,
  focusAfterLevel,
  hasLevelAbove,
} from "#/src/internal-calendar.ts";
import {
  type CalendarLink,
  CalendarLinkContext,
  type TurnedPage,
} from "#/src/internal-calendar-link.tsx";
import {
  type HeaderPart,
  LevelCarrierContext,
  type MonthPart,
  type MonthsListPart,
  type YearsListPart,
} from "#/src/internal-carrier-contexts.tsx";
import type { LevelGroupSettings } from "#/src/internal-level-group.tsx";
import { clampLevel } from "#/src/internal-pages.ts";
import {
  type MonthSettings,
  monthSettings,
  type MonthsListSettings,
  type YearsListSettings,
} from "#/src/internal-shared-settings.ts";
import { createFirstToday } from "#/src/internal-today.ts";
import { MonthLevelGroup, type MonthLevelGroupProps } from "#/src/MonthLevelGroup.tsx";
import { toDateString } from "#/src/to-date-string.ts";
import type { CalendarLevel, DateStringValue, DateValue } from "#/src/types.ts";
import { YearLevelGroup, type YearLevelGroupProps } from "#/src/YearLevelGroup.tsx";

const styles = stylex.create({ root: {} });

type CalendarAriaLabels = {
  /** The accessible name of the label above the days, in place of its text. */
  monthLevelControl?: string;
  /** The accessible name of the label above the months, in place of its text. */
  yearLevelControl?: string;
  nextMonth?: string;
  previousMonth?: string;
  nextYear?: string;
  previousYear?: string;
  nextDecade?: string;
  previousDecade?: string;
};

export type CalendarProps = ElementProps<
  "div",
  typeof styles,
  Omit<
    LevelGroupSettings,
    "onPrevious" | "onNext" | "previousDisabled" | "nextDisabled" | "levelControlAriaLabel"
  > &
    MonthSettings &
    MonthsListSettings &
    YearsListSettings & {
      /** Writes the label above the days: format tokens, or a function that gets a day of the month as `YYYY-MM-DD`. */
      monthLabelFormat?: MonthLevelGroupProps["monthLabelFormat"];
      /** Writes the label above the months: format tokens, or a function that gets a day of the year as `YYYY-MM-DD`. */
      yearLabelFormat?: YearLevelGroupProps["yearLabelFormat"];
      /** Writes the label above the years: format tokens, or a function that gets the first and the last year of the decade as `YYYY-MM-DD`. */
      decadeLabelFormat?: DecadeLevelGroupProps["decadeLabelFormat"];
      /** What to show: the days of a month, the months of a year or the years of a decade. Giving it makes the level controlled: a press then only calls `onLevelChange`. */
      level?: CalendarLevel;
      /** What to show at first while `level` is not given, `month` unless given. */
      defaultLevel?: CalendarLevel;
      /** Called with the level to show when a label, a month or a year is pressed. */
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
      /** The accessible names of the controls of each level, over `previousLabel` and `nextLabel`. */
      ariaLabels?: CalendarAriaLabels;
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
      /** Called with the new date when the months turn onward, or a key goes a year on. */
      onNextYear?: (date: DateStringValue) => void;
      /** Called with the new date when the months turn back, or a key goes a year back. */
      onPreviousYear?: (date: DateStringValue) => void;
      /** Called with the new date when the years turn onward, or a key goes ten years on. */
      onNextDecade?: (date: DateStringValue) => void;
      /** Called with the new date when the years turn back, or a key goes ten years back. */
      onPreviousDecade?: (date: DateStringValue) => void;
      /** While focus is in the calendar, Ctrl or Cmd with ArrowUp and ArrowDown goes a year back and on, with Shift too ten years, Shift with PageUp and PageDown a year from a day, and Y shows the months. */
      enableKeyboardNavigation?: boolean;
      /** Shows a `<select>` of the months and one of the years in place of the label. */
      withNativeLevelSelect?: boolean;
      /** The first and the last year to choose from. Without it they come from `minDate` and `maxDate`, or else from 100 years ago to 50 years from now. */
      yearsSelectRange?: readonly [number, number];
    },
  "levelsGroup" | "calendarHeaderSelect" | HeaderPart | MonthPart | MonthsListPart | YearsListPart
>;

const defaults = defaultsOf<CalendarProps>("Calendar")({
  enableKeyboardNavigation: true,
  maxLevel: "decade",
  minLevel: "month",
});

const sharedSettings = [
  "previousIcon",
  "nextIcon",
  "headerControlsOrder",
  "numberOfColumns",
  "size",
  "fullWidth",
  "minDate",
  "maxDate",
  "locale",
  "withCellSpacing",
] as const satisfies readonly (keyof CalendarProps)[];
const daysSettings = [
  ...sharedSettings,
  ...monthSettings,
  "monthLabelFormat",
] as const satisfies readonly (keyof CalendarProps)[];
const monthsSettings = [
  ...sharedSettings,
  "monthsListFormat",
  "getMonthControlProps",
  "yearLabelFormat",
] as const satisfies readonly (keyof CalendarProps)[];
const yearsSettings = [
  ...sharedSettings,
  "yearsListFormat",
  "getYearControlProps",
  "decadeLabelFormat",
] as const satisfies readonly (keyof CalendarProps)[];

const turnHandlers = {
  previous: { month: "onPreviousMonth", year: "onPreviousYear", decade: "onPreviousDecade" },
  next: { month: "onNextMonth", year: "onNextYear", decade: "onNextDecade" },
} as const;

type Asked = {
  readonly level?: CalendarLevel;
  readonly date?: DateStringValue;
  readonly turned?: Pick<TurnedPage, "to" | "period">;
  readonly picked?: "month" | "year";
};

type FocusBefore = {
  readonly control: Element;
  readonly isInGrid: boolean;
  readonly column: number | undefined;
};

const keptFocus = ":focus:not(:disabled, [data-hidden])";

function hasFocusElsewhere(calendar: HTMLElement): boolean {
  const root = calendar.getRootNode();
  const focused = "activeElement" in root ? root.activeElement : null;
  return (
    focused instanceof Element &&
    focused !== calendar.ownerDocument.body &&
    !calendar.contains(focused)
  );
}

export function Calendar(rawProps: CalendarProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const { root } = createParts("Calendar", styles, props, {
    keep: [
      ...daysSettings,
      ...monthsSettings,
      ...yearsSettings,
      "level",
      "defaultLevel",
      "onLevelChange",
      "minLevel",
      "maxLevel",
      "date",
      "defaultDate",
      "onDateChange",
      "columnsToScroll",
      "ariaLabels",
      "previousLabel",
      "nextLabel",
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
  const [heldLevel, setLevel] = createConsumerValue<CalendarLevel>({
    value: () => props.level,
    defaultValue: () => props.defaultLevel,
    finalValue: () => "month",
    onChange: (level) => props.onLevelChange?.(level),
  });
  const [heldDate, setDate] = createConsumerValue<DateStringValue | null>({
    value: () => toDateString(props.date),
    defaultValue: () => toDateString(props.defaultDate),
    finalValue: () => null,
    onChange: (date) => date !== null && props.onDateChange?.(date),
  });
  const level = createMemo(() => clampLevel(heldLevel(), props.minLevel, props.maxLevel));
  const date = createMemo(() => heldDate() || firstDate());

  const drawn: { root?: HTMLElement; focusBefore?: FocusBefore } = {};
  const labels = () => [
    ...(drawn.root?.querySelectorAll<HTMLElement>("button[data-level-control]") ?? []),
  ];
  const focusGrid = () =>
    drawn.root?.querySelector<HTMLElement>('table [tabindex="0"]')?.focus({ preventScroll: true });

  function ask({ level: nextLevel, date: nextDate, turned, picked }: Asked) {
    if (turned && nextDate !== undefined) {
      props[turnHandlers[turned.to][turned.period]]?.(nextDate);
    }
    if (nextDate !== undefined) setDate(nextDate);
    if (nextLevel !== undefined) setLevel(nextLevel);
    return picked;
  }
  const take = (event: CalendarEvent) =>
    ask(
      calendarAfter({ level: level(), date: date() }, event, {
        ...bounds(),
        minLevel: props.minLevel,
        maxLevel: props.maxLevel,
        numberOfColumns: props.numberOfColumns,
        columnsToScroll: props.columnsToScroll,
      }),
    );

  const page = createMemo(() => ({ level: level(), date: date() }));
  createRenderEffect(page, () => {
    const control = drawn.root?.querySelector(":focus");
    const column = labels().findIndex((label) => label === control);
    drawn.focusBefore = control
      ? {
          control,
          isInGrid: control.closest("table") !== null,
          column: column === -1 ? undefined : column,
        }
      : undefined;
  });
  createEffect(page, (shown, before) => {
    const { focusBefore, root: calendar } = drawn;
    if (focusBefore === undefined || calendar === undefined) return;
    if (untrack(() => props.static) || hasFocusElsewhere(calendar)) return;
    if (shown.level === before?.level) {
      const { control, isInGrid } = focusBefore;
      const isLost = !control.isConnected || control.matches(":disabled, [data-hidden]");
      if (isInGrid && isLost && calendar.querySelector(keptFocus) === null) focusGrid();
      return;
    }
    const target = focusAfterLevel(focusBefore.column, labels().length);
    if (target.on === "grid") focusGrid();
    else labels()[target.column].focus({ preventScroll: true });
  });

  const link: CalendarLink = {
    today,
    columnsToScroll: () => props.columnsToScroll,
    hasYearKeys: () => props.enableKeyboardNavigation,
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
            isDisabled: props.date !== undefined && props.onDateChange === undefined,
          }
        : undefined,
  };
  const turn = (to: "previous" | "next") => () => {
    take({ kind: "turn", to });
  };
  const rise = () => {
    take({ kind: "rise" });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!props.enableKeyboardNavigation || props.static) return;
    if (event.defaultPrevented || event.altKey) return;
    const isHeld = event.ctrlKey || event.metaKey;
    if (isHeld && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      take({
        kind: "jump",
        to: event.key === "ArrowUp" ? "previous" : "next",
        period: event.shiftKey ? "decade" : "year",
      });
      return;
    }
    const asksForMonths = !isHeld && event.key.toLowerCase() === "y" && level() === "month";
    if (!asksForMonths || !hasLevelAbove(level(), props.maxLevel)) return;
    event.preventDefault();
    rise();
  };

  return (
    <div
      {...root}
      data-first-today={mark()}
      ref={[
        (element: HTMLElement) => {
          drawn.root = element;
        },
        untrack(() => root.ref) ?? [],
      ]}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        onKeyDown(event);
      }}
    >
      <LevelCarrierContext value={carrierOf("Calendar", props, theme, { passesUnstyled: true })}>
        <CalendarLinkContext value={link}>
          <Switch>
            <Match when={level() === "month"}>
              <MonthLevelGroup
                {...pickProps(props, daysSettings)}
                month={date()}
                hasNextLevel={hasLevelAbove("month", props.maxLevel)}
                levelControlAriaLabel={props.ariaLabels?.monthLevelControl}
                previousLabel={props.ariaLabels?.previousMonth ?? props.previousLabel}
                nextLabel={props.ariaLabels?.nextMonth ?? props.nextLabel}
                onPrevious={turn("previous")}
                onNext={turn("next")}
                onLevelClick={rise}
                unstyled={props.unstyled}
              />
            </Match>
            <Match when={level() === "year"}>
              <YearLevelGroup
                {...pickProps(props, monthsSettings)}
                year={date()}
                hasNextLevel={hasLevelAbove("year", props.maxLevel)}
                levelControlAriaLabel={props.ariaLabels?.yearLevelControl}
                previousLabel={props.ariaLabels?.previousYear ?? props.previousLabel}
                nextLabel={props.ariaLabels?.nextYear ?? props.nextLabel}
                onPrevious={turn("previous")}
                onNext={turn("next")}
                onLevelClick={rise}
                unstyled={props.unstyled}
              />
            </Match>
            <Match when={level() === "decade"}>
              <DecadeLevelGroup
                {...pickProps(props, yearsSettings)}
                decade={date()}
                previousLabel={props.ariaLabels?.previousDecade ?? props.previousLabel}
                nextLabel={props.ariaLabels?.nextDecade ?? props.nextLabel}
                onPrevious={turn("previous")}
                onNext={turn("next")}
                unstyled={props.unstyled}
              />
            </Match>
          </Switch>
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
