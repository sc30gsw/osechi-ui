import type { JSX } from "@solidjs/web";
import {
  callHandler,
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
import { Day } from "#/src/Day.tsx";
import { isDayDisabled } from "#/src/internal-bounds.ts";
import { givenDay } from "#/src/internal-given-controls.ts";
import { dateLabel, defaultLabelFormats } from "#/src/internal-labels.ts";
import {
  type MonthCarriedPart,
  MonthCarrierContext,
  useLevelCarrier,
} from "#/src/internal-carrier-contexts.tsx";
import { useDayPicker } from "#/src/internal-day-picker.tsx";
import { useLevelFocus } from "#/src/internal-level-focus.tsx";
import { isSamePeriod } from "#/src/internal-periods.ts";
import { createTabStop } from "#/src/internal-tab-stop.ts";
import { createToday } from "#/src/internal-today.ts";
import { isWeekend, monthWeeks, weekNumber } from "#/src/internal-weeks.ts";
import { type MonthSettings, monthSettings } from "#/src/internal-shared-settings.ts";
import { monthVariables } from "#/src/Month.variables.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { DateStringValue } from "#/src/types.ts";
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
    padding: { default: 0, "[data-with-spacing]": "0.03125rem" },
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
    fontWeight: tokens["--osechi-font-weight-regular"],
    padding: 0,
    textAlign: "center",
    width: "var(--wn-size)",
  },
});

export type MonthProps = ElementProps<
  "table",
  typeof styles,
  MonthSettings & {
    /** Any day of the month shown, written `YYYY-MM-DD`. */
    month: DateStringValue;
    /** Width and height of a day: `xs` to `xl`, a number of pixels or any CSS length. The names of the weekdays and the week numbers grow with it. */
    size?: VariableProp<
      typeof monthVariables,
      "wn-size",
      "xs" | "sm" | "md" | "lg" | "xl" | (string & {}) | number
    >;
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
  const focus = useLevelFocus();
  const picker = useDayPicker();
  const { root, part } = createParts(monthVariables, styles, props, {
    keep: ["month", "size", "fullWidth", "children", ...monthSettings],
    own: {
      get role() {
        return props.static ? undefined : "grid";
      },
    },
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
          {
            hidden: props.hideOutsideDates && isOutside(date),
            ...givenDay(date, disabled, props.getDayProps),
          },
        ]),
      ),
  );
  const tabStop = createTabStop({
    dates: () => [...days()].flatMap(([date, { hidden }]) => (hidden ? [] : [date])),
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
        <tbody {...part("monthTbody")} ref={(body) => focus?.draw({ body, rows: weeks })}>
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
                        highlightToday={props.highlightToday}
                        renderDay={props.renderDay}
                        fullWidth={props.fullWidth}
                        aria-label={labelOf(date())}
                        {...days().get(date())}
                        tabindex={tabIndexOf(date())}
                        onClick={(event) => {
                          callHandler(days().get(date())?.onClick, event);
                          picker?.pick(date());
                        }}
                        onMouseEnter={(event) => {
                          callHandler(days().get(date())?.onMouseEnter, event);
                          if (!days().get(date())?.disabled) picker?.hover(date());
                        }}
                        onKeyDown={(event) => {
                          callHandler(days().get(date())?.onKeyDown, event);
                          if (!props.static) focus?.press(event, date());
                        }}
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
