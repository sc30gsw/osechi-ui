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
  type YearsListPart,
  useLevelCarrier,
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
import type { YearsListSettings } from "#/src/internal-shared-settings.ts";
import { LevelsGroup } from "#/src/LevelsGroup.tsx";
import { DecadeLevel, type DecadeLevelProps } from "#/src/DecadeLevel.tsx";
import type { DateStringValue } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

const levelSettings = [
  ...groupHeaderSettings,
  ...groupListSettings,
  "yearsListFormat",
  "getYearControlProps",
  "decadeLabelFormat",
] as const satisfies readonly (keyof DecadeLevelProps)[];

export type DecadeLevelGroupProps = ElementProps<
  "div",
  typeof styles,
  LevelGroupSettings &
    DateListLevelSettings &
    YearsListSettings & {
      /** A day of the first ten years to show, written `YYYY-MM-DD`: `2026-04-11` shows 2020 to 2029 first. */
      decade: DateStringValue;
      /** Writes the label of each ten years: format tokens for the first and the last year, or a function that gets the first day of each as `YYYY-MM-DD`. */
      decadeLabelFormat?: DecadeLevelProps["decadeLabelFormat"];
    },
  HeaderPart | YearsListPart
>;

const defaults = defaultsOf<DecadeLevelGroupProps>("DecadeLevelGroup")({ numberOfColumns: 1 });

export function DecadeLevelGroup(rawProps: DecadeLevelGroupProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const calendar = useLevelCarrier();
  const keys = listKeys({
    period: "year",
    limits: () => ({ minDate: props.minDate, maxDate: props.maxDate }),
    controlProps: () => props.getYearControlProps,
  });
  const { root } = createParts("DecadeLevelGroup", styles, props, {
    keep: [...levelSettings, ...pagesSettings, "decade"],
    wraps: [],
    carried: calendar?.({ root: "levelsGroup" }),
  });
  const settings = settingsOf(props, levelSettings);
  return (
    <LevelsGroup {...root} size={props.size} fullWidth={props.fullWidth} unstyled={props.unstyled}>
      <LevelCarrierContext
        value={carrierOf("DecadeLevelGroup", props, theme, {
          passesUnstyled: true,
          outer: calendar,
        })}
      >
        <LevelPages level="decade" date={props.decade} settings={props} keys={keys}>
          {(shown) => (
            <DecadeLevel
              {...settings}
              decade={shown.page}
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

DecadeLevelGroup.classes = {
  root: stableClass("DecadeLevelGroup", "root"),
  calendarHeader: stableClass("DecadeLevelGroup", "calendarHeader"),
  calendarHeaderControl: stableClass("DecadeLevelGroup", "calendarHeaderControl"),
  calendarHeaderControlIcon: stableClass("DecadeLevelGroup", "calendarHeaderControlIcon"),
  calendarHeaderLevel: stableClass("DecadeLevelGroup", "calendarHeaderLevel"),
  yearsList: stableClass("DecadeLevelGroup", "yearsList"),
  yearsListRow: stableClass("DecadeLevelGroup", "yearsListRow"),
  yearsListCell: stableClass("DecadeLevelGroup", "yearsListCell"),
  yearsListControl: stableClass("DecadeLevelGroup", "yearsListControl"),
};
DecadeLevelGroup.extend = extend<DecadeLevelGroupProps>;
DecadeLevelGroup.withProps = withProps(DecadeLevelGroup);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DecadeLevelGroup: DecadeLevelGroupProps;
  }
}
