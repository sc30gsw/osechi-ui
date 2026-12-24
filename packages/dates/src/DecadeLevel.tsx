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
import { type DateListSettings, dateListSettings } from "#/src/internal-date-list.tsx";
import { decadeRange } from "#/src/internal-lists.ts";
import { defaultLabelFormats, dateLabel } from "#/src/internal-labels.ts";
import {
  type HeaderPart,
  LevelCarrierContext,
  type YearsListPart,
} from "#/src/internal-carrier-contexts.tsx";
import { invalidDate } from "#/src/internal-values.ts";
import {
  LevelHeader,
  levelHeaderSettings,
  type LevelHeaderSettings,
} from "#/src/internal-level-header.tsx";
import { YearsList, type YearsListProps } from "#/src/YearsList.tsx";
import type { DateStringValue } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

export type DecadeLevelProps = ElementProps<
  "div",
  typeof styles,
  LevelHeaderSettings &
    Omit<DateListSettings, "children"> &
    Pick<YearsListProps, "yearsListFormat" | "getYearControlProps"> & {
      /** A day of the ten years to show, written `YYYY-MM-DD`: `2026-04-11` shows 2020 to 2029. */
      decade: DateStringValue;
      /** Writes the label of the header: format tokens for each of its two years, or a function that gets the first day of the first and of the last year as `YYYY-MM-DD`. */
      decadeLabelFormat?:
        | string
        | ((firstYear: DateStringValue, lastYear: DateStringValue) => JSX.Element);
      /** Not taken: the header and the years are the content. */
      children?: never;
    },
  HeaderPart | YearsListPart
>;

const defaults = defaultsOf<DecadeLevelProps>("DecadeLevel")({
  decadeLabelFormat: defaultLabelFormats.decadeLevel,
});

export function DecadeLevel(rawProps: DecadeLevelProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const dates = useDatesContext();
  const { root } = createParts("DecadeLevel", styles, props, {
    keep: [
      ...levelHeaderSettings,
      ...dateListSettings,
      "yearsListFormat",
      "getYearControlProps",
      "decade",
      "decadeLabelFormat",
    ],
    mod: () => [sizeMod(props.size), { decadeLevel: true }],
  });
  const label = () => {
    const given = props.decadeLabelFormat;
    const [first, last] = decadeRange(props.decade);
    if (typeof given === "function" && first !== invalidDate) return given(first, last);
    const format = typeof given === "function" ? defaultLabelFormats.decadeLevel : given;
    const locale = dates.getLocale(props.locale);
    return `${dateLabel(first, { format, locale })} – ${dateLabel(last, { format, locale })}`;
  };
  return (
    <div {...root}>
      <LevelCarrierContext value={carrierOf("DecadeLevel", props, theme, { passesUnstyled: true })}>
        <LevelHeader isTop level="decade" page={props.decade} label={label()} settings={props} />
        <YearsList
          decade={props.decade}
          locale={props.locale}
          minDate={props.minDate}
          maxDate={props.maxDate}
          yearsListFormat={props.yearsListFormat}
          getYearControlProps={props.getYearControlProps}
          withCellSpacing={props.withCellSpacing}
          size={props.size}
          fullWidth={props.fullWidth}
          unstyled={props.unstyled}
        />
      </LevelCarrierContext>
    </div>
  );
}

DecadeLevel.classes = {
  root: stableClass("DecadeLevel", "root"),
  calendarHeader: stableClass("DecadeLevel", "calendarHeader"),
  calendarHeaderControl: stableClass("DecadeLevel", "calendarHeaderControl"),
  calendarHeaderControlIcon: stableClass("DecadeLevel", "calendarHeaderControlIcon"),
  calendarHeaderLevel: stableClass("DecadeLevel", "calendarHeaderLevel"),
  yearsList: stableClass("DecadeLevel", "yearsList"),
  yearsListRow: stableClass("DecadeLevel", "yearsListRow"),
  yearsListCell: stableClass("DecadeLevel", "yearsListCell"),
  yearsListControl: stableClass("DecadeLevel", "yearsListControl"),
};
DecadeLevel.extend = extend<DecadeLevelProps>;
DecadeLevel.withProps = withProps(DecadeLevel);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DecadeLevel: DecadeLevelProps;
  }
}
