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
  type QuartersListPart,
} from "#/src/internal-carrier-contexts.tsx";
import {
  LevelHeader,
  levelHeaderSettings,
  type LevelHeaderSettings,
  levelUpSettings,
} from "#/src/internal-level-header.tsx";
import type {
  CalendarHeaderLevelSettings,
  QuartersListSettings,
} from "#/src/internal-shared-settings.ts";
import { QuartersList } from "#/src/QuartersList.tsx";
import type { DateLabelFormat, DateStringValue } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

export type QuarterLevelProps = ElementProps<
  "div",
  typeof styles,
  LevelHeaderSettings &
    CalendarHeaderLevelSettings &
    DateListLevelSettings &
    QuartersListSettings & {
      /** Any day of the year shown, written `YYYY-MM-DD`. */
      year: DateStringValue;
      /** Writes the label of the header: format tokens, or a function that gets `year` as `YYYY-MM-DD`. */
      yearLabelFormat?: DateLabelFormat<JSX.Element>;
      /** Not taken: the header and the quarters are the content. */
      children?: never;
    },
  HeaderPart | QuartersListPart
>;

const defaults = defaultsOf<QuarterLevelProps>("QuarterLevel")({
  yearLabelFormat: defaultLabelFormats.yearLevel,
});

export function QuarterLevel(rawProps: QuarterLevelProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const dates = useDatesContext();
  const group = useLevelCarrier();
  const { root } = createParts("QuarterLevel", styles, props, {
    keep: [
      ...levelHeaderSettings,
      ...levelUpSettings,
      ...dateListSettings,
      "quartersListFormat",
      "getQuarterControlProps",
      "year",
      "yearLabelFormat",
    ],
    mod: () => [sizeMod(props.size), { quarterLevel: true }],
  });
  const label = () =>
    dateLabel(props.year, {
      format: props.yearLabelFormat,
      locale: dates.getLocale(props.locale),
    });
  return (
    <div {...root}>
      <LevelCarrierContext
        value={carrierOf("QuarterLevel", props, theme, { passesUnstyled: true, outer: group })}
      >
        <LevelHeader level="year" page={props.year} label={label()} settings={props} />
        <QuartersList
          year={props.year}
          locale={props.locale}
          minDate={props.minDate}
          maxDate={props.maxDate}
          quartersListFormat={props.quartersListFormat}
          getQuarterControlProps={props.getQuarterControlProps}
          withCellSpacing={props.withCellSpacing}
          size={props.size}
          fullWidth={props.fullWidth}
          unstyled={props.unstyled}
        />
      </LevelCarrierContext>
    </div>
  );
}

QuarterLevel.classes = {
  root: stableClass("QuarterLevel", "root"),
  calendarHeader: stableClass("QuarterLevel", "calendarHeader"),
  calendarHeaderControl: stableClass("QuarterLevel", "calendarHeaderControl"),
  calendarHeaderControlIcon: stableClass("QuarterLevel", "calendarHeaderControlIcon"),
  calendarHeaderLevel: stableClass("QuarterLevel", "calendarHeaderLevel"),
  quartersList: stableClass("QuarterLevel", "quartersList"),
  quartersListRow: stableClass("QuarterLevel", "quartersListRow"),
  quartersListCell: stableClass("QuarterLevel", "quartersListCell"),
  quartersListControl: stableClass("QuarterLevel", "quartersListControl"),
};
QuarterLevel.extend = extend<QuarterLevelProps>;
QuarterLevel.withProps = withProps(QuarterLevel);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    QuarterLevel: QuarterLevelProps;
  }
}
