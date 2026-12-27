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
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { primaryColors } from "@osechi/core/authoring/primary-colors.stylex";
import { statuses } from "@osechi/core/authoring/statuses.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { createMemo, For, Show } from "solid-js";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { Day } from "#/src/Day.tsx";
import { isDayDisabled } from "#/src/internal-bounds.ts";
import { givenDay, givenWeek } from "#/src/internal-given-controls.ts";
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
import { WeekControl } from "#/src/internal-week-control.tsx";
import { WeekdaysRow } from "#/src/WeekdaysRow.tsx";

const cap = `var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]})`;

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
    "--day-end-end-corner": {
      default: null,
      "[data-week-cell]:last-child": "var(--week-end-corner)",
    },
    "--day-start-end-corner": {
      default: null,
      "[data-week-cell]:last-child": "var(--week-start-corner)",
    },
    backgroundColor: {
      default: "transparent",
      "[data-week-hovered]:not([data-week])": {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default"],
      },
      '[data-week="in-range"]': primaryColors["1"],
      '[data-week="selected"]': {
        default: primaryColors["6"],
        "[data-week-hovered]": { default: null, "@media (hover: hover)": primaryColors["7"] },
      },
    },
    borderEndEndRadius: {
      default: null,
      "[data-week-cell]:last-child": "var(--week-end-corner)",
    },
    borderStartEndRadius: {
      default: null,
      "[data-week-cell]:last-child": "var(--week-start-corner)",
    },
    padding: { default: 0, "[data-with-spacing]": "0.5px" },
  },
  monthRow: {
    "--week-end-corner": { default: cap, "[data-joins-next]": "0px" },
    "--week-start-corner": { default: cap, "[data-joins-previous]": "0px" },
  },
  monthTbody: {
    "::before": {
      content: { default: null, ":not(:first-child)": '""' },
      display: "block",
      height: "0.25rem",
    },
  },
  monthThead: {},
  weekControl: {
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    appearance: "none",
    backgroundColor: "transparent",
    borderRadius: cap,
    borderStyle: "none",
    borderWidth: 0,
    color: "inherit",
    cursor: { default: "pointer", ":disabled": "not-allowed" },
    display: "flex",
    fontFamily: "inherit",
    fontSize: "inherit",
    fontWeight: "inherit",
    height: "var(--wn-size)",
    justifyContent: "center",
    opacity: { default: null, ":disabled": statuses.disabledOpacity },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: 0,
    touchAction: "manipulation",
    width: "100%",
  },
  weekNumber: {
    backgroundColor: {
      default: "transparent",
      "[data-week-hovered]:not([data-week])": {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default"],
      },
      '[data-week="in-range"]': primaryColors["1"],
      '[data-week="selected"]': {
        default: primaryColors["6"],
        "[data-week-hovered]": { default: null, "@media (hover: hover)": primaryColors["7"] },
      },
    },
    borderEndStartRadius: { default: null, "[data-week-cell]": "var(--week-end-corner)" },
    borderStartStartRadius: { default: null, "[data-week-cell]": "var(--week-start-corner)" },
    color: {
      default: tokens["--osechi-color-muted"],
      "[data-week-hovered]:not([data-week])": tokens["--osechi-color-text"],
      '[data-week="in-range"]': tokens["--osechi-color-text"],
      '[data-week="selected"]': primaryColors.contrast,
    },
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "calc(var(--wn-size) / 2.8)",
    fontWeight: 400,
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
    mod: () => [
      sizeMod(props.size),
      { fullWidth: props.fullWidth, weekMode: picker?.weeks !== undefined },
    ],
    carried: level?.({
      root: "month",
      monthThead: "monthThead",
      monthTbody: "monthTbody",
      monthRow: "monthRow",
      monthCell: "monthCell",
      weekNumber: "weekNumber",
      weekControl: "weekControl",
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
  const today = createToday(() => props.month);
  const tabStop = createTabStop({
    dates: () => [...days()].flatMap(([date, { hidden }]) => (hidden ? [] : [date])),
    controls: days,
    today,
    period: () => "day",
  });
  const weekControls = createMemo(() => {
    const controls = picker?.weeks;
    if (controls === undefined) return new Map<DateStringValue, ReturnType<typeof givenWeek>>();
    const isOff = (date: DateStringValue) => limited().get(date) === true;
    return new Map(weeks().map((week) => [week[0], givenWeek(week, isOff, controls)]));
  });
  const weekStop = createTabStop({
    dates: () => [...weekControls().keys()],
    controls: weekControls,
    today: () => weeks().find((week) => week.some((date) => date === today()))?.[0],
    period: () => "day",
  });
  const isMarked = (date: DateStringValue, mark: "selected" | "inRange") => {
    const day = days().get(date);
    return Boolean(day?.[mark]) && !day?.disabled;
  };
  const markOf = (week: readonly DateStringValue[], isInRange: boolean) => {
    const isSelected =
      weekControls().get(week[0])?.selected || week.some((date) => isMarked(date, "selected"));
    if (isSelected) return "selected";
    return isInRange ? "in-range" : undefined;
  };
  const weekLooks = createMemo(() => {
    const controls = picker?.weeks;
    if (controls === undefined) return [];
    const inRange = weeks().map((week) => week.some((date) => isMarked(date, "inRange")));
    return weeks().map((week, row) => ({
      mark: markOf(week, inRange[row]),
      isHovered: controls.hovered() === week[0],
      joinsPrevious: inRange[row] && inRange[row - 1],
      joinsNext: inRange[row] && inRange[row + 1],
    }));
  });
  const weekCell = (row: number, date?: DateStringValue) => {
    const look = weekLooks().at(row);
    if (look === undefined || (date && days().get(date)?.hidden)) return {};
    return {
      "data-week-cell": "",
      "data-week": look.mark,
      "data-week-hovered": look.isHovered ? "" : undefined,
    };
  };
  const labelOf = (date: DateStringValue) =>
    props.getDayAriaLabel?.(date) ||
    dateLabel(date, {
      format: defaultLabelFormats.dayName,
      locale: dates.getLocale(props.locale),
    });
  const tabIndexOf = (date: DateStringValue) => {
    if (props.static) return undefined;
    return !picker?.weeks && date === tabStop() ? 0 : -1;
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
            {(week, row) => (
              <tr
                {...part("monthRow")}
                data-joins-previous={weekLooks().at(row)?.joinsPrevious ? "" : undefined}
                data-joins-next={weekLooks().at(row)?.joinsNext ? "" : undefined}
              >
                <Show when={props.withWeekNumbers}>
                  <td {...part("weekNumber")} {...weekCell(row)}>
                    <Show when={picker?.weeks} fallback={weekNumber(week())}>
                      {(controls) => (
                        <WeekControl
                          part={part}
                          given={weekControls().get(week()[0])}
                          tabindex={weekStop() === week()[0] ? 0 : -1}
                          onPick={() => controls().pick(week()[0])}
                          onPoint={() => controls().hover(week()[0])}
                          onKeyDown={(event) => focus?.press(event, week()[0], "weeks")}
                        >
                          {weekNumber(week())}
                        </WeekControl>
                      )}
                    </Show>
                  </td>
                </Show>
                <For each={week()} keyed={false}>
                  {(date) => (
                    <td
                      {...part("monthCell")}
                      data-with-spacing={props.withCellSpacing ? "" : undefined}
                      {...weekCell(row, date())}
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
                        data-in-week={picker?.weeks ? "" : undefined}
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
  weekControl: stableClass("Month", "weekControl"),
  day: stableClass("Month", "day"),
};
Month.extend = extend<MonthProps>;
Month.withProps = withProps(Month);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    Month: MonthProps;
  }
}
