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
import type { DateListLevelSettings } from "#/src/internal-date-list.tsx";
import {
  type HeaderPart,
  LevelCarrierContext,
  type QuartersListPart,
} from "#/src/internal-carrier-contexts.tsx";
import {
  groupHeaderSettings,
  groupListSettings,
  type LevelGroupSettings,
  LevelPages,
  listKeys,
  pagesSettings,
  settingsOf,
} from "#/src/internal-level-group.tsx";
import { levelUpSettings } from "#/src/internal-level-header.tsx";
import type {
  CalendarHeaderLevelSettings,
  QuartersListSettings,
} from "#/src/internal-shared-settings.ts";
import { LevelsGroup } from "#/src/LevelsGroup.tsx";
import { QuarterLevel, type QuarterLevelProps } from "#/src/QuarterLevel.tsx";
import type { DateStringValue } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

const levelSettings = [
  ...groupHeaderSettings,
  ...levelUpSettings,
  ...groupListSettings,
  "quartersListFormat",
  "getQuarterControlProps",
  "yearLabelFormat",
] as const satisfies readonly (keyof QuarterLevelProps)[];

export type QuarterLevelGroupProps = ElementProps<
  "div",
  typeof styles,
  LevelGroupSettings &
    CalendarHeaderLevelSettings &
    DateListLevelSettings &
    QuartersListSettings & {
      /** Any day of the first year shown, written `YYYY-MM-DD`. */
      year: DateStringValue;
      /** Writes the label of each year: format tokens, or a function that gets a day of the year as `YYYY-MM-DD`. */
      yearLabelFormat?: QuarterLevelProps["yearLabelFormat"];
    },
  HeaderPart | QuartersListPart
>;

const defaults = defaultsOf<QuarterLevelGroupProps>("QuarterLevelGroup")({ numberOfColumns: 1 });

export function QuarterLevelGroup(rawProps: QuarterLevelGroupProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const keys = listKeys({
    period: "quarter",
    limits: () => ({ minDate: props.minDate, maxDate: props.maxDate }),
    controlProps: () => props.getQuarterControlProps,
  });
  const { root } = createParts("QuarterLevelGroup", styles, props, {
    keep: [...levelSettings, ...pagesSettings, "year"],
    wraps: [],
  });
  const settings = settingsOf(props, levelSettings);
  return (
    <LevelsGroup {...root} size={props.size} fullWidth={props.fullWidth} unstyled={props.unstyled}>
      <LevelCarrierContext
        value={carrierOf("QuarterLevelGroup", props, theme, { passesUnstyled: true })}
      >
        <LevelPages level="year" date={props.year} settings={props} keys={keys}>
          {(shown) => (
            <QuarterLevel
              {...settings}
              year={shown.page}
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

QuarterLevelGroup.classes = {
  root: stableClass("QuarterLevelGroup", "root"),
  calendarHeader: stableClass("QuarterLevelGroup", "calendarHeader"),
  calendarHeaderControl: stableClass("QuarterLevelGroup", "calendarHeaderControl"),
  calendarHeaderControlIcon: stableClass("QuarterLevelGroup", "calendarHeaderControlIcon"),
  calendarHeaderLevel: stableClass("QuarterLevelGroup", "calendarHeaderLevel"),
  quartersList: stableClass("QuarterLevelGroup", "quartersList"),
  quartersListRow: stableClass("QuarterLevelGroup", "quartersListRow"),
  quartersListCell: stableClass("QuarterLevelGroup", "quartersListCell"),
  quartersListControl: stableClass("QuarterLevelGroup", "quartersListControl"),
};
QuarterLevelGroup.extend = extend<QuarterLevelGroupProps>;
QuarterLevelGroup.withProps = withProps(QuarterLevelGroup);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    QuarterLevelGroup: QuarterLevelGroupProps;
  }
}
