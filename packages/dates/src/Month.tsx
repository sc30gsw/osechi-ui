import type { JSX } from "@solidjs/web";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  isNamedSize,
  sizeMod,
  stableClass,
  useTheme,
  type VariableProp,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { createMemo, For, Show } from "solid-js";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { Day, type DayProps } from "#/src/Day.tsx";
import { isDayDisabled } from "#/src/internal-bounds.ts";
import { dateLabel, defaultLabelFormats } from "#/src/internal-labels.ts";
import {
  type MonthCarriedPart,
  MonthCarrierContext,
  useLevelCarrier,
} from "#/src/internal-carrier-contexts.tsx";
import { isSamePeriod } from "#/src/internal-periods.ts";
import { createTabStop } from "#/src/internal-tab-stop.ts";
import { createToday } from "#/src/internal-today.ts";
import { isWeekend, monthWeeks, weekNumber } from "#/src/internal-weeks.ts";
import { monthVariables } from "#/src/Month.variables.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { DateLabelFormat, DateStringValue, DateValue, DayOfWeek } from "#/src/types.ts";
import { WeekdaysRow } from "#/src/WeekdaysRow.tsx";

const styles = stylex.create({
  root: {
    "--wn-size": {
      default: "2.25rem",
      '[data-size="xs"]': "1.875rem",
      '[data-size="sm"]': "2.25rem",
      '[data-size="md"]': "2.625rem",
      '[data-size="lg"]': "3rem",
      '[data-size="xl"]': "3.375rem",
    },
    borderCollapse: "collapse",
    tableLayout: "fixed",
    width: { default: null, "[data-full-width]": "100%" },
  },
  monthCell: {
    padding: { default: 0, "[data-with-spacing]": "0.5px" },
  },
  monthRow: {},
  monthTbody: {
    "::before": {
      content: { default: null, ":not(:first-child)": '""' },
      display: "block",
      height: "0.25rem",
    },
  },
  monthThead: {},
  weekNumber: {
    color: tokens["--osechi-color-muted"],
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "calc(var(--wn-size) / 2.8)",
    fontWeight: 400,
    padding: 0,
    textAlign: "center",
    width: "var(--wn-size)",
  },
});

type GivenToDay = Omit<Partial<DayProps>, "classes" | "styles" | "vars" | "tabindex"> & {
  readonly [Attribute in `data-${string}`]?: string | number | boolean;
} & {
  /** Not taken: the month decides which day Tab reaches. */
  tabindex?: never;
};

export type MonthProps = ElementProps<
  "table",
  typeof styles,
  {
    /** Any day of the month shown, written `YYYY-MM-DD`. */
    month: DateStringValue;
    /** Renders each day as a `<div>` that takes no focus, for a month that is only shown. */
    static?: boolean;
    /** Width and height of a day: `xs` to `xl`, a number of pixels or any CSS length. The names of the weekdays and the week numbers grow with it. */
    size?: VariableProp<
      typeof monthVariables,
      "wn-size",
      "xs" | "sm" | "md" | "lg" | "xl" | (string & {}) | number
    >;
    /** A BCP 47 language tag, over the `locale` of `DatesProvider`. */
    locale?: string;
    /** The first day of each week, over the one of `DatesProvider`. */
    firstDayOfWeek?: DayOfWeek;
    /** The days of the weekend, over those of `DatesProvider`. */
    weekendDays?: readonly DayOfWeek[];
    /** How the name of each weekday is written, `"dd"` when none is given. A function gets a date of that weekday as `YYYY-MM-DD`, never one of the current week. */
    weekdayFormat?: DateLabelFormat<JSX.Element>;
    /** Gives the props of each day, over those the month gives it: `disabled`, even `undefined`, wins over the bounds and `excludeDate`. Tab reaches the first enabled day with `selected`. */
    getDayProps?: (date: DateStringValue) => GivenToDay | undefined;
    /** Disables each day it gives `true` for. */
    excludeDate?: (date: DateStringValue) => boolean;
    /** Disables the days before it. */
    minDate?: DateValue;
    /** Disables the days after it. */
    maxDate?: DateValue;
    /** Replaces the number of each day, which stays where this gives nothing, `""` or `0`. */
    renderDay?: (date: DateStringValue) => JSX.Element;
    /** Hides the days of the months before and after. Their cells stay. */
    hideOutsideDates?: boolean;
    hideWeekdays?: boolean;
    /** Names each day for assistive technology. A day it gives nothing or `""` for keeps its date as its name, such as `15 April 2022` in the month's language. */
    getDayAriaLabel?: (date: DateStringValue) => string | undefined;
    /** Puts half a pixel around each day. */
    withCellSpacing?: boolean;
    /** Paints today, which the browser's clock and time zone decide after hydration and again at each midnight. */
    highlightToday?: boolean;
    /** Puts the ISO week number before each week. */
    withWeekNumbers?: boolean;
    /** Fills the width of the parent, with each day as tall as it is wide, but never lower than `size` makes it. */
    fullWidth?: boolean;
    /** Not taken: the days are the content. */
    children?: never;
  },
  MonthCarriedPart
>;

const defaults = defaultsOf<MonthProps>(monthVariables)({ withCellSpacing: true });

export function Month(rawProps: MonthProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const dates = useDatesContext();
  const level = useLevelCarrier();
  const { root, part } = createParts(monthVariables, styles, props, {
    keep: [
      "month",
      "static",
      "size",
      "locale",
      "firstDayOfWeek",
      "weekendDays",
      "weekdayFormat",
      "getDayProps",
      "excludeDate",
      "minDate",
      "maxDate",
      "renderDay",
      "hideOutsideDates",
      "hideWeekdays",
      "getDayAriaLabel",
      "withCellSpacing",
      "highlightToday",
      "withWeekNumbers",
      "fullWidth",
      "children",
    ],
    variables: { "wn-size": () => (isNamedSize(props.size) ? undefined : props.size) },
    mod: () => [sizeMod(props.size), { fullWidth: props.fullWidth }],
    carried: level?.({
      root: "month",
      monthThead: "monthThead",
      monthTbody: "monthTbody",
      monthRow: "monthRow",
      monthCell: "monthCell",
      weekNumber: "weekNumber",
    }),
  });
  const weeks = createMemo(() =>
    monthWeeks(props.month, {
      firstDayOfWeek: dates.getFirstDayOfWeek(props.firstDayOfWeek),
      consistentWeeks: dates.consistentWeeks,
    }),
  );
  const limited = createMemo(() => {
    const limits = {
      minDate: toDateString(props.minDate),
      maxDate: toDateString(props.maxDate),
      excludeDate: props.excludeDate,
    };
    return new Map(
      weeks()
        .flat()
        .map((date) => [date, isDayDisabled(date, limits)]),
    );
  });
  const isOutside = (date: DateStringValue) => !isSamePeriod(date, props.month, "month");
  const days = createMemo(
    () =>
      new Map(
        [...limited()].map(([date, disabled]) => [
          date,
          { disabled, ...props.getDayProps?.(date) },
        ]),
      ),
  );
  const tabStop = createTabStop({
    dates: () => [...days().keys()].filter((date) => !(props.hideOutsideDates && isOutside(date))),
    controls: days,
    today: createToday(() => props.month),
    period: () => "day",
  });
  const labelOf = (date: DateStringValue) =>
    props.getDayAriaLabel?.(date) ||
    dateLabel(date, {
      format: defaultLabelFormats.dayName,
      locale: dates.getLocale(props.locale),
    });
  const tabIndexOf = (date: DateStringValue) => {
    if (props.static) return undefined;
    return date === tabStop() ? 0 : -1;
  };
  const weekdaysSize = () =>
    !props.size || isNamedSize(props.size) ? props.size : "calc(var(--wn-size) / 3)";
  return (
    <table {...root}>
      <MonthCarrierContext
        value={carrierOf<MonthCarriedPart>("Month", props, theme, {
          passesUnstyled: true,
          outer: level,
        })}
      >
        <Show when={!props.hideWeekdays}>
          <thead {...part("monthThead")}>
            <WeekdaysRow
              size={weekdaysSize()}
              locale={props.locale}
              firstDayOfWeek={props.firstDayOfWeek}
              weekdayFormat={props.weekdayFormat}
              withWeekNumbers={props.withWeekNumbers}
            />
          </thead>
        </Show>
        <tbody {...part("monthTbody")}>
          <For each={weeks()} keyed={false}>
            {(week) => (
              <tr {...part("monthRow")}>
                <Show when={props.withWeekNumbers}>
                  <td {...part("weekNumber")}>{weekNumber(week())}</td>
                </Show>
                <For each={week()} keyed={false}>
                  {(date) => (
                    <td
                      {...part("monthCell")}
                      data-with-spacing={props.withCellSpacing ? "" : undefined}
                    >
                      <Day
                        date={date()}
                        size={props.size}
                        static={props.static}
                        weekend={isWeekend(date(), dates.getWeekendDays(props.weekendDays))}
                        outside={isOutside(date())}
                        hidden={props.hideOutsideDates && isOutside(date())}
                        highlightToday={props.highlightToday}
                        renderDay={props.renderDay}
                        fullWidth={props.fullWidth}
                        aria-label={labelOf(date())}
                        {...days().get(date())}
                        tabindex={tabIndexOf(date())}
                      />
                    </td>
                  )}
                </For>
              </tr>
            )}
          </For>
        </tbody>
      </MonthCarrierContext>
    </table>
  );
}

Month.classes = {
  root: stableClass("Month", "root"),
  weekdaysRow: stableClass("Month", "weekdaysRow"),
  weekday: stableClass("Month", "weekday"),
  monthThead: stableClass("Month", "monthThead"),
  monthTbody: stableClass("Month", "monthTbody"),
  monthRow: stableClass("Month", "monthRow"),
  monthCell: stableClass("Month", "monthCell"),
  weekNumber: stableClass("Month", "weekNumber"),
  day: stableClass("Month", "day"),
};
Month.extend = extend<MonthProps>;
Month.withProps = withProps(Month);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    Month: MonthProps;
  }
}
