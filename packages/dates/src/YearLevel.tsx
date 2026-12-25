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
import { type DateListLevelSettings, dateListSettings } from "#/src/internal-date-list.tsx";
import { defaultLabelFormats, dateLabel } from "#/src/internal-labels.ts";
import {
  type HeaderPart,
  LevelCarrierContext,
  useLevelCarrier,
  type MonthsListPart,
} from "#/src/internal-carrier-contexts.tsx";
import {
  LevelHeader,
  levelHeaderSettings,
  type LevelHeaderSettings,
  levelUpSettings,
} from "#/src/internal-level-header.tsx";
import type {
  CalendarHeaderLevelSettings,
  MonthsListSettings,
} from "#/src/internal-shared-settings.ts";
import { MonthsList } from "#/src/MonthsList.tsx";
import type { DateLabelFormat, DateStringValue } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

export type YearLevelProps = ElementProps<
  "div",
  typeof styles,
  LevelHeaderSettings &
    CalendarHeaderLevelSettings &
    DateListLevelSettings &
    MonthsListSettings & {
      /** Any day of the year shown, written `YYYY-MM-DD`. */
      year: DateStringValue;
      /** Writes the label of the header: format tokens, or a function that gets `year` as `YYYY-MM-DD`. */
      yearLabelFormat?: DateLabelFormat<JSX.Element>;
      /** Not taken: the header and the months are the content. */
      children?: never;
    },
  HeaderPart | MonthsListPart
>;

const defaults = defaultsOf<YearLevelProps>("YearLevel")({
  yearLabelFormat: defaultLabelFormats.yearLevel,
});

export function YearLevel(rawProps: YearLevelProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const dates = useDatesContext();
  const group = useLevelCarrier();
  const { root } = createParts("YearLevel", styles, props, {
    keep: [
      ...levelHeaderSettings,
      ...levelUpSettings,
      ...dateListSettings,
      "monthsListFormat",
      "getMonthControlProps",
      "year",
      "yearLabelFormat",
    ],
    mod: () => [sizeMod(props.size), { yearLevel: true }],
  });
  const label = () =>
    dateLabel(props.year, {
      format: props.yearLabelFormat,
      locale: dates.getLocale(props.locale),
    });
  return (
    <div {...root}>
      <LevelCarrierContext
        value={carrierOf("YearLevel", props, theme, { passesUnstyled: true, outer: group })}
      >
        <LevelHeader level="year" page={props.year} label={label()} settings={props} />
        <MonthsList
          year={props.year}
          locale={props.locale}
          minDate={props.minDate}
          maxDate={props.maxDate}
          monthsListFormat={props.monthsListFormat}
          getMonthControlProps={props.getMonthControlProps}
          withCellSpacing={props.withCellSpacing}
          size={props.size}
          fullWidth={props.fullWidth}
          unstyled={props.unstyled}
        />
      </LevelCarrierContext>
    </div>
  );
}

YearLevel.classes = {
  root: stableClass("YearLevel", "root"),
  calendarHeader: stableClass("YearLevel", "calendarHeader"),
  calendarHeaderControl: stableClass("YearLevel", "calendarHeaderControl"),
  calendarHeaderControlIcon: stableClass("YearLevel", "calendarHeaderControlIcon"),
  calendarHeaderLevel: stableClass("YearLevel", "calendarHeaderLevel"),
  monthsList: stableClass("YearLevel", "monthsList"),
  monthsListRow: stableClass("YearLevel", "monthsListRow"),
  monthsListCell: stableClass("YearLevel", "monthsListCell"),
  monthsListControl: stableClass("YearLevel", "monthsListControl"),
};
YearLevel.extend = extend<YearLevelProps>;
YearLevel.withProps = withProps(YearLevel);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    YearLevel: YearLevelProps;
  }
}
