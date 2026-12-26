import type { JSX } from "@solidjs/web";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  sizeMod,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import * as stylex from "@stylexjs/stylex";
import {
  DateListBody,
  type DateListSettings,
  dateListSettings,
} from "#/src/internal-date-list.tsx";
import { defaultLabelFormats } from "#/src/internal-labels.ts";
import { useLevelCarrier } from "#/src/internal-carrier-contexts.tsx";
import type { QuartersListSettings } from "#/src/internal-shared-settings.ts";
import type { DateStringValue } from "#/src/types.ts";

const styles = stylex.create({
  root: {
    borderCollapse: "collapse",
    borderWidth: 0,
    width: { default: null, "[data-full-width]": "100%" },
  },
  row: {},
  cell: {
    padding: { default: 0, "[data-with-spacing]": "0.5px" },
  },
  control: {
    width: {
      default: null,
      ":not([data-full-width])": "calc(var(--dpc-size) * 7 / 4 + 0.0703125rem)",
    },
  },
});

export type QuartersListProps = ElementProps<
  "table",
  typeof styles,
  DateListSettings &
    QuartersListSettings & {
      /** A day of the year to show, written `YYYY-MM-DD`. */
      year: DateStringValue;
    }
>;

const defaults = defaultsOf<QuartersListProps>("QuartersList")({
  quartersListFormat: defaultLabelFormats.quarterControl,
  withCellSpacing: true,
});

export function QuartersList(rawProps: QuartersListProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("QuartersList", styles, props, {
    keep: [...dateListSettings, "year", "quartersListFormat", "getQuarterControlProps"],
    mod: () => [sizeMod(props.size), { fullWidth: props.fullWidth }],
    carried: useLevelCarrier()?.({
      root: "quartersList",
      row: "quartersListRow",
      cell: "quartersListCell",
      control: "quartersListControl",
    }),
  });
  return (
    <table {...root}>
      <DateListBody
        period="quarter"
        page={props.year}
        format={props.quartersListFormat}
        controlProps={props.getQuarterControlProps}
        settings={props}
        part={part}
      />
    </table>
  );
}

QuartersList.classes = {
  root: stableClass("QuartersList", "root"),
  row: stableClass("QuartersList", "row"),
  cell: stableClass("QuartersList", "cell"),
  control: stableClass("QuartersList", "control"),
};
QuartersList.extend = extend<QuartersListProps>;
QuartersList.withProps = withProps(QuartersList);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    QuartersList: QuartersListProps;
  }
}
