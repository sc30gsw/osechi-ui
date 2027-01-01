import type { JSX } from "@solidjs/web";
import { modAttributes, pickProps, sizeMod } from "@osechi/core/authoring";
import { createMemo, For, Match, Switch, untrack } from "solid-js";
import { CalendarHeader, type CalendarHeaderProps } from "#/src/CalendarHeader.tsx";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { directionOf, isHeld, jumpOf } from "#/src/internal-arrows.ts";
import { type DateBounds, isDayDisabled } from "#/src/internal-bounds.ts";
import { useCalendarLink } from "#/src/internal-calendar-link.tsx";
import { DateListBody, type StyledPart } from "#/src/internal-date-list.tsx";
import { useDayPicker } from "#/src/internal-day-picker.tsx";
import { dayCommandOf, moveFromDay, weekCommandOf } from "#/src/internal-day-focus.ts";
import { givenDay, givenListControl, givenWeek } from "#/src/internal-given-controls.ts";
import { dateLabel, defaultLabelFormats } from "#/src/internal-labels.ts";
import {
  createGroupFocus,
  type FocusedControls,
  type KeyMoves,
  LevelFocusContext,
} from "#/src/internal-level-focus.tsx";
import { SelectPageContext } from "#/src/internal-level-select.ts";
import { moveInList } from "#/src/internal-list-focus.ts";
import { decadeRange } from "#/src/internal-lists.ts";
import { isTurnDisabled, pageDates, type Turn } from "#/src/internal-pages.ts";
import {
  type CalendarHeaderSettings,
  type MonthSettings,
  monthSettings,
  type MonthsListSettings,
  type YearsListSettings,
} from "#/src/internal-shared-settings.ts";
import { type ListPartRole, type ShownList, useListOfAYear } from "#/src/internal-shown-list.tsx";
import { weekFrom } from "#/src/internal-weeks.ts";
import { invalidDate } from "#/src/internal-values.ts";
import { Month } from "#/src/Month.tsx";
import { toDateString } from "#/src/to-date-string.ts";
import type { CalendarLevel, DateLabelFormat, DateStringValue } from "#/src/types.ts";

type HeaderSettings = Omit<
  CalendarHeaderSettings,
  "onPrevious" | "onNext" | "withPrevious" | "withNext" | "levelControlAriaLabel"
>;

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

export type CalendarPagesSettings = HeaderSettings &
  MonthSettings &
  MonthsListSettings &
  YearsListSettings & {
    /** How many pages to show next to each other. The first has the previous button and the last has the next one. */
    numberOfColumns?: number;
    /** Size of the headers and of every control below them: `xs` to `xl`, a number of pixels or any CSS length. */
    size?: CalendarHeaderProps["size"];
    /** Writes the label above the days: format tokens, or a function that gets a day of the month as `YYYY-MM-DD`. */
    monthLabelFormat?: DateLabelFormat<JSX.Element>;
    /** Writes the label above the months: format tokens, or a function that gets a day of the year as `YYYY-MM-DD`. */
    yearLabelFormat?: DateLabelFormat<JSX.Element>;
    /** Writes the label above the years: format tokens, or a function that gets the first and the last year of the decade as `YYYY-MM-DD`. */
    decadeLabelFormat?:
      | string
      | ((firstYear: DateStringValue, lastYear: DateStringValue) => JSX.Element);
    /** The accessible names of the controls of each level, over `previousLabel` and `nextLabel`. */
    ariaLabels?: CalendarAriaLabels;
  };

export const calendarPagesDefaults = {
  decadeLabelFormat: defaultLabelFormats.decadeLevel,
  monthLabelFormat: defaultLabelFormats.monthLevel,
  monthsListFormat: defaultLabelFormats.monthControl,
  numberOfColumns: 1,
  withCellSpacing: true,
  yearLabelFormat: defaultLabelFormats.yearLevel,
  yearsListFormat: defaultLabelFormats.yearControl,
} as const satisfies CalendarPagesSettings;

export const calendarPagesSettings = [
  "previousIcon",
  "nextIcon",
  "previousLabel",
  "nextLabel",
  "headerControlsOrder",
  "numberOfColumns",
  "size",
  "fullWidth",
  "monthLabelFormat",
  "yearLabelFormat",
  "decadeLabelFormat",
  "ariaLabels",
  "monthsListFormat",
  "getMonthControlProps",
  "yearsListFormat",
  "getYearControlProps",
  ...monthSettings,
] as const satisfies readonly (keyof CalendarPagesSettings)[];

type ShownSettings = CalendarPagesSettings &
  Required<Pick<CalendarPagesSettings, keyof typeof calendarPagesDefaults>> & {
    readonly unstyled?: boolean;
  };

const partsOfLists = {
  year: {
    table: "monthsList",
    row: "monthsListRow",
    cell: "monthsListCell",
    control: "monthsListControl",
  },
  decade: {
    table: "yearsList",
    row: "yearsListRow",
    cell: "yearsListCell",
    control: "yearsListControl",
  },
} as const;

type ListLevel = keyof typeof partsOfLists;
type ListPart = (typeof partsOfLists)[ListLevel][ListPartRole];

type CalendarPagesProps = {
  level: CalendarLevel;
  date: DateStringValue;
  settings: ShownSettings;
  hasNextLevel: boolean;
  part: (name: "levelsGroup" | ListPart) => StyledPart;
  onTurn: (to: Turn) => void;
  onRise: () => void;
};

const labelsOfLevels = {
  month: { label: "monthLevelControl", previous: "previousMonth", next: "nextMonth" },
  year: { label: "yearLevelControl", previous: "previousYear", next: "nextYear" },
  decade: { label: undefined, previous: "previousDecade", next: "nextDecade" },
} as const;

const sizeAttributes = ({ size, fullWidth }: ShownSettings) =>
  modAttributes([sizeMod(size), { fullWidth }]);

const boundsOf = (settings: ShownSettings): DateBounds => ({
  minDate: toDateString(settings.minDate),
  maxDate: toDateString(settings.maxDate),
});

function createShownList(
  props: Pick<CalendarPagesProps, "settings" | "part">,
  shownLevel: () => ListLevel,
): () => ShownList {
  const calendar = useCalendarLink();
  const listOfAYear = useListOfAYear();
  return () => {
    const settings = props.settings;
    const level = shownLevel();
    if (level === "year" && listOfAYear !== undefined) return listOfAYear;
    return {
      period: level === "year" ? "month" : "year",
      get format() {
        return level === "year" ? settings.monthsListFormat : settings.yearsListFormat;
      },
      get controlProps() {
        return level === "year" ? settings.getMonthControlProps : settings.getYearControlProps;
      },
      part: (role) => props.part(partsOfLists[level][role]),
      pick: (date) => calendar?.pick(date),
      point: (event, date) => calendar?.point(event, date),
    };
  };
}

type DayKeys = KeyMoves<ReturnType<typeof dayCommandOf> & {}>;

function createDayKeys(props: CalendarPagesProps): (on: FocusedControls) => DayKeys {
  const calendar = useCalendarLink();
  const weekControls = useDayPicker()?.weeks;
  const dates = useDatesContext();
  return (on) => ({
    commandOf: (event, isRtl) => {
      const jump = jumpOf(event);
      if (jump !== undefined) return calendar?.hasYearKeys() ? jump : undefined;
      if (isHeld(event)) return undefined;
      if (on === "weeks") return weekCommandOf(event.key);
      return dayCommandOf({
        key: event.key,
        isShift: event.shiftKey && calendar?.hasYearKeys() === true,
        isRtl,
      });
    },
    turnedPeriod: (command) => ("period" in command ? command.period : undefined),
    move: (from, command, pages) => {
      const settings = props.settings;
      const limits = { ...boundsOf(settings), excludeDate: settings.excludeDate };
      const firstDayOfWeek = dates.getFirstDayOfWeek(settings.firstDayOfWeek);
      const isOff = (date: DateStringValue) => isDayDisabled(date, limits);
      return moveFromDay(from, command, {
        ...pages,
        ...limits,
        controls: on,
        firstDayOfWeek,
        consistentWeeks: dates.consistentWeeks,
        hideOutsideDates: settings.hideOutsideDates,
        isDisabled: (date) => {
          if (on === "weeks" && weekControls) {
            return givenWeek(weekFrom(date, firstDayOfWeek), isOff, weekControls).disabled;
          }
          const day = givenDay(date, isOff(date), settings.getDayProps);
          return Boolean(day.disabled || day.hidden);
        },
      });
    },
  });
}

function listKeys(
  props: CalendarPagesProps,
  list: () => ShownList,
): KeyMoves<ReturnType<typeof directionOf> & {}> {
  return {
    commandOf: (event, isRtl) => (isHeld(event) ? undefined : directionOf(event.key, isRtl)),
    move: (from, direction, pages) => {
      const bounds = boundsOf(props.settings);
      const { period, controlProps } = list();
      return moveInList(from.date, direction, {
        ...pages,
        period,
        isDisabled: (date) =>
          Boolean(givenListControl(date, period, bounds, controlProps).disabled),
      });
    },
  };
}

type PageBodyProps = Pick<CalendarPagesProps, "settings" | "part"> & {
  level: CalendarLevel;
  page: DateStringValue;
  name: string | undefined;
};

function ListPage(props: PageBodyProps & { level: ListLevel }): JSX.Element {
  const list = createShownList(props, () => props.level);
  return (
    <table
      {...list().part("table")}
      {...sizeAttributes(props.settings)}
      aria-label={props.name}
      role="grid"
    >
      <DateListBody list={list()} page={props.page} settings={props.settings} />
    </table>
  );
}

function PageBody(props: PageBodyProps): JSX.Element {
  return (
    <Switch>
      <Match when={props.level === "month"}>
        <Month
          {...pickProps(props.settings, monthSettings)}
          month={props.page}
          aria-label={props.name}
          size={props.settings.size}
          fullWidth={props.settings.fullWidth}
          unstyled={props.settings.unstyled}
        />
      </Match>
      <Match when={props.level !== "month" && props.level}>
        {(level) => (
          <ListPage
            level={level()}
            page={props.page}
            name={props.name}
            settings={props.settings}
            part={props.part}
          />
        )}
      </Match>
    </Switch>
  );
}

export function CalendarPages(props: CalendarPagesProps): JSX.Element {
  const calendar = useCalendarLink();
  const listOfAYear = useListOfAYear();
  const dates = useDatesContext();
  const pages = createMemo(() =>
    pageDates(props.date, props.level, props.settings.numberOfColumns),
  );
  const isTurnOff = (turn: Turn) =>
    isTurnDisabled(
      turn,
      { date: props.date, numberOfColumns: pages().length, ...boundsOf(props.settings) },
      props.level,
    );
  const focusWith = <Command,>(keys: (on: FocusedControls) => KeyMoves<Command>) =>
    createGroupFocus<Command>({
      level: () => props.level,
      shown: () => ({
        date: props.date,
        numberOfColumns: pages().length,
        columnsToScroll: calendar?.columnsToScroll(),
        canTurn: (turn) => !isTurnOff(turn),
      }),
      pages,
      awaitFocus: (awaited) => calendar?.awaitFocus(awaited),
      turn: ({ to, showing }, command) =>
        calendar?.show({
          to,
          period: keys("days").turnedPeriod?.(command) ?? props.level,
          date: showing,
        }),
      keys,
    });
  const listKeysOf = (level: ListLevel) => {
    const keys = listKeys(
      props,
      createShownList(props, () => level),
    );
    return () => keys;
  };
  const level = untrack(() => props.level);
  const focusOf =
    level === "month" ? focusWith(createDayKeys(props)) : focusWith(listKeysOf(level));

  const locale = () => dates.getLocale(props.settings.locale);
  const labelOf = (page: DateStringValue): JSX.Element => {
    const settings = props.settings;
    if (props.level !== "decade") {
      const format = props.level === "month" ? settings.monthLabelFormat : settings.yearLabelFormat;
      return dateLabel(page, { format, locale: locale() });
    }
    const { decadeLabelFormat } = settings;
    const [first, last] = decadeRange(page);
    const isWritten = typeof decadeLabelFormat === "function";
    if (isWritten && first !== invalidDate) return decadeLabelFormat(first, last);
    const format = isWritten ? defaultLabelFormats.decadeLevel : decadeLabelFormat;
    return [first, last].map((year) => dateLabel(year, { format, locale: locale() })).join(" – ");
  };
  const nameOfLevel = () =>
    props.level === "year" ? (listOfAYear?.period ?? props.level) : props.level;
  const nameOf = (control: "label" | Turn) => {
    const name = labelsOfLevels[props.level][control];
    return name && props.settings.ariaLabels?.[name];
  };

  return (
    <div {...props.part("levelsGroup")} {...sizeAttributes(props.settings)}>
      <For each={pages()} keyed={false}>
        {(page, column) => {
          const label = createMemo(() => labelOf(page()));
          const labelText = () => {
            const written = label();
            return typeof written === "string" ? written : undefined;
          };
          return (
            <LevelFocusContext value={focusOf(column)}>
              <div
                {...modAttributes([
                  sizeMod(props.settings.size),
                  {
                    [`${nameOfLevel()}Level`]: true,
                  },
                ])}
              >
                <SelectPageContext
                  value={{
                    level: () => props.level,
                    page,
                    locale: () => props.settings.locale,
                    bounds: () => boundsOf(props.settings),
                  }}
                >
                  <CalendarHeader
                    label={label()}
                    previousIcon={props.settings.previousIcon}
                    nextIcon={props.settings.nextIcon}
                    previousLabel={nameOf("previous") ?? props.settings.previousLabel}
                    nextLabel={nameOf("next") ?? props.settings.nextLabel}
                    levelControlAriaLabel={nameOf("label")}
                    onPrevious={() => props.onTurn("previous")}
                    onNext={() => props.onTurn("next")}
                    onLevelClick={() => props.onRise()}
                    hasNextLevel={props.hasNextLevel}
                    previousDisabled={isTurnOff("previous")}
                    nextDisabled={isTurnOff("next")}
                    withPrevious={column === 0}
                    withNext={column === pages().length - 1}
                    headerControlsOrder={props.settings.headerControlsOrder}
                    size={props.settings.size}
                    fullWidth={props.settings.fullWidth}
                    unstyled={props.settings.unstyled}
                  />
                </SelectPageContext>
                <PageBody
                  level={props.level}
                  page={page()}
                  name={labelText()}
                  settings={props.settings}
                  part={props.part}
                />
              </div>
            </LevelFocusContext>
          );
        }}
      </For>
    </div>
  );
}
