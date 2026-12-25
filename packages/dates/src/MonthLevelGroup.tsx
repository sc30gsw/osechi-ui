import type { JSX } from "@solidjs/web";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  useTheme,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import * as stylex from "@stylexjs/stylex";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { isDayDisabled } from "#/src/internal-bounds.ts";
import {
  type HeaderPart,
  LevelCarrierContext,
  type MonthPart,
  useLevelCarrier,
} from "#/src/internal-carrier-contexts.tsx";
import { useCalendarLink } from "#/src/internal-calendar-link.tsx";
import { type DayCommand, dayCommandOf, moveFromDay } from "#/src/internal-day-focus.ts";
import type { KeyMoves } from "#/src/internal-level-focus.tsx";
import {
  groupHeaderSettings,
  type LevelGroupSettings,
  LevelPages,
  pagesSettings,
  settingsOf,
} from "#/src/internal-level-group.tsx";
import { levelUpSettings } from "#/src/internal-level-header.tsx";
import {
  type CalendarHeaderLevelSettings,
  type MonthSettings,
  monthSettings,
} from "#/src/internal-shared-settings.ts";
import { LevelsGroup } from "#/src/LevelsGroup.tsx";
import { MonthLevel, type MonthLevelProps } from "#/src/MonthLevel.tsx";
import { toDateString } from "#/src/to-date-string.ts";
import type { DateStringValue } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

const levelSettings = [
  ...groupHeaderSettings,
  ...levelUpSettings,
  ...monthSettings,
  "monthLabelFormat",
] as const satisfies readonly (keyof MonthLevelProps)[];

export type MonthLevelGroupProps = ElementProps<
  "div",
  typeof styles,
  LevelGroupSettings &
    CalendarHeaderLevelSettings &
    MonthSettings & {
      /** Any day of the first month shown, written `YYYY-MM-DD`. */
      month: DateStringValue;
      /** Writes the label of each month: format tokens, or a function that gets a day of the month as `YYYY-MM-DD`. */
      monthLabelFormat?: MonthLevelProps["monthLabelFormat"];
    },
  HeaderPart | MonthPart
>;

const defaults = defaultsOf<MonthLevelGroupProps>("MonthLevelGroup")({ numberOfColumns: 1 });

export function MonthLevelGroup(rawProps: MonthLevelGroupProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const carried = useLevelCarrier();
  const calendar = useCalendarLink();
  const dates = useDatesContext();
  const keys: KeyMoves<DayCommand> = {
    commandOf: ({ key, shiftKey }, isRtl) =>
      dayCommandOf({ key, isShift: shiftKey && calendar?.hasYearKeys() === true, isRtl }),
    isYearTurn: (command) => command.kind === "page" && command.period === "year",
    move: (from, command, pages) => {
      const limits = {
        minDate: toDateString(props.minDate),
        maxDate: toDateString(props.maxDate),
        excludeDate: props.excludeDate,
      };
      return moveFromDay(from, command, {
        ...pages,
        ...limits,
        controls: "days",
        firstDayOfWeek: dates.getFirstDayOfWeek(props.firstDayOfWeek),
        consistentWeeks: dates.consistentWeeks,
        hideOutsideDates: props.hideOutsideDates,
        isDisabled: (date) => {
          const day = { disabled: isDayDisabled(date, limits), ...props.getDayProps?.(date) };
          return Boolean(day.disabled || day.hidden);
        },
      });
    },
  };
  const { root } = createParts("MonthLevelGroup", styles, props, {
    keep: [...levelSettings, ...pagesSettings, "month"],
    wraps: [],
    carried: carried?.({ root: "levelsGroup" }),
  });
  const settings = settingsOf(props, levelSettings);
  return (
    <LevelsGroup {...root} size={props.size} fullWidth={props.fullWidth} unstyled={props.unstyled}>
      <LevelCarrierContext
        value={carrierOf("MonthLevelGroup", props, theme, { passesUnstyled: true, outer: carried })}
      >
        <LevelPages level="month" date={props.month} settings={props} keys={keys}>
          {(shown) => (
            <MonthLevel
              {...settings}
              month={shown.page}
              withPrevious={shown.withPrevious}
              withNext={shown.withNext}
              levelControlAriaLabel={shown.levelControlAriaLabel}
              unstyled={props.unstyled}
            />
          )}
        </LevelPages>
      </LevelCarrierContext>
    </LevelsGroup>
  );
}

MonthLevelGroup.classes = {
  root: stableClass("MonthLevelGroup", "root"),
  calendarHeader: stableClass("MonthLevelGroup", "calendarHeader"),
  calendarHeaderControl: stableClass("MonthLevelGroup", "calendarHeaderControl"),
  calendarHeaderControlIcon: stableClass("MonthLevelGroup", "calendarHeaderControlIcon"),
  calendarHeaderLevel: stableClass("MonthLevelGroup", "calendarHeaderLevel"),
  month: stableClass("MonthLevelGroup", "month"),
  weekdaysRow: stableClass("MonthLevelGroup", "weekdaysRow"),
  weekday: stableClass("MonthLevelGroup", "weekday"),
  monthThead: stableClass("MonthLevelGroup", "monthThead"),
  monthTbody: stableClass("MonthLevelGroup", "monthTbody"),
  monthRow: stableClass("MonthLevelGroup", "monthRow"),
  monthCell: stableClass("MonthLevelGroup", "monthCell"),
  weekNumber: stableClass("MonthLevelGroup", "weekNumber"),
  day: stableClass("MonthLevelGroup", "day"),
};
MonthLevelGroup.extend = extend<MonthLevelGroupProps>;
MonthLevelGroup.withProps = withProps(MonthLevelGroup);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    MonthLevelGroup: MonthLevelGroupProps;
  }
}
