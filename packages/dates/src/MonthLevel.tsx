import type { JSX } from "@solidjs/web";
import {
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
import * as stylex from "@stylexjs/stylex";
import { useDatesContext } from "#/src/dates-provider.tsx";

import { defaultLabelFormats, dateLabel } from "#/src/internal-labels.ts";
import {
  type HeaderPart,
  LevelCarrierContext,
  type MonthPart,
} from "#/src/internal-carrier-contexts.tsx";
import {
  LevelHeader,
  levelHeaderSettings,
  type LevelHeaderSettings,
  levelUpSettings,
} from "#/src/internal-level-header.tsx";
import type { CalendarHeaderLevelSettings, MonthSettings } from "#/src/internal-shared-settings.ts";
import { Month } from "#/src/Month.tsx";
import type { DateLabelFormat, DateStringValue } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

const monthSettings = [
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
  "static",
] as const satisfies readonly (keyof MonthSettings)[];

export type MonthLevelProps = ElementProps<
  "div",
  typeof styles,
  LevelHeaderSettings &
    CalendarHeaderLevelSettings &
    MonthSettings & {
      /** Any day of the month shown, written `YYYY-MM-DD`. */
      month: DateStringValue;
      /** Writes the label of the header: format tokens, or a function that gets `month` as `YYYY-MM-DD`. */
      monthLabelFormat?: DateLabelFormat<JSX.Element>;
      /** Not taken: the header and the month are the content. */
      children?: never;
    },
  HeaderPart | MonthPart
>;

const defaults = defaultsOf<MonthLevelProps>("MonthLevel")({
  monthLabelFormat: defaultLabelFormats.monthLevel,
});

export function MonthLevel(rawProps: MonthLevelProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const dates = useDatesContext();
  const { root } = createParts("MonthLevel", styles, props, {
    keep: [
      ...levelHeaderSettings,
      ...levelUpSettings,
      ...monthSettings,
      "month",
      "monthLabelFormat",
      "children",
    ],
    mod: () => [sizeMod(props.size), { monthLevel: true }],
  });
  const label = () =>
    dateLabel(props.month, {
      format: props.monthLabelFormat,
      locale: dates.getLocale(props.locale),
    });
  return (
    <div {...root}>
      <LevelCarrierContext value={carrierOf("MonthLevel", props, theme, { passesUnstyled: true })}>
        <LevelHeader level="month" page={props.month} label={label()} settings={props} />
        <Month
          month={props.month}
          locale={props.locale}
          firstDayOfWeek={props.firstDayOfWeek}
          weekendDays={props.weekendDays}
          weekdayFormat={props.weekdayFormat}
          getDayProps={props.getDayProps}
          excludeDate={props.excludeDate}
          minDate={props.minDate}
          maxDate={props.maxDate}
          renderDay={props.renderDay}
          hideOutsideDates={props.hideOutsideDates}
          hideWeekdays={props.hideWeekdays}
          getDayAriaLabel={props.getDayAriaLabel}
          withCellSpacing={props.withCellSpacing}
          highlightToday={props.highlightToday}
          withWeekNumbers={props.withWeekNumbers}
          static={props.static}
          size={props.size}
          fullWidth={props.fullWidth}
          unstyled={props.unstyled}
        />
      </LevelCarrierContext>
    </div>
  );
}

MonthLevel.classes = {
  root: stableClass("MonthLevel", "root"),
  calendarHeader: stableClass("MonthLevel", "calendarHeader"),
  calendarHeaderControl: stableClass("MonthLevel", "calendarHeaderControl"),
  calendarHeaderControlIcon: stableClass("MonthLevel", "calendarHeaderControlIcon"),
  calendarHeaderLevel: stableClass("MonthLevel", "calendarHeaderLevel"),
  month: stableClass("MonthLevel", "month"),
  weekdaysRow: stableClass("MonthLevel", "weekdaysRow"),
  weekday: stableClass("MonthLevel", "weekday"),
  monthThead: stableClass("MonthLevel", "monthThead"),
  monthTbody: stableClass("MonthLevel", "monthTbody"),
  monthRow: stableClass("MonthLevel", "monthRow"),
  monthCell: stableClass("MonthLevel", "monthCell"),
  weekNumber: stableClass("MonthLevel", "weekNumber"),
  day: stableClass("MonthLevel", "day"),
};
MonthLevel.extend = extend<MonthLevelProps>;
MonthLevel.withProps = withProps(MonthLevel);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    MonthLevel: MonthLevelProps;
  }
}
