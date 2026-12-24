import type { JSX } from "@solidjs/web";
import { createMemo, For } from "solid-js";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { isOutOfBounds } from "#/src/internal-bounds.ts";
import { dateLabel } from "#/src/internal-labels.ts";
import { type ListedPeriod, listRows } from "#/src/internal-lists.ts";
import { isSamePeriod } from "#/src/internal-periods.ts";
import { dateInTabOrder } from "#/src/internal-tab-order.ts";
import { createToday } from "#/src/internal-today.ts";
import { PickerControl, type PickerControlProps } from "#/src/PickerControl.tsx";
import { toDateString } from "#/src/to-date-string.ts";
import type { DateLabelFormat, DateStringValue, DateValue } from "#/src/types.ts";

export type DateListSettings = {
  /** Disables each control that ends before this date. */
  minDate?: DateValue;
  /** Disables each control that starts after this date. */
  maxDate?: DateValue;
  /** The language of the labels, in place of that of the `DatesProvider`: a BCP 47 language tag, such as `en` or `pt-BR`. */
  locale?: string;
  /** Leaves half a pixel around each control. */
  withCellSpacing?: boolean;
  /** Fills the width of the parent, which the controls share. */
  fullWidth?: boolean;
  /** Size of every control: `xs` to `xl`, a number of pixels or any CSS length. */
  size?: PickerControlProps["size"];
  /** Not taken: the list makes its own content. */
  children?: never;
};

export const dateListSettings = [
  "minDate",
  "maxDate",
  "locale",
  "withCellSpacing",
  "fullWidth",
  "size",
  "children",
] as const satisfies readonly (keyof DateListSettings)[];

export type DateListControlProps = PickerControlProps & {
  readonly [attribute: `data-${string}`]: string | number | boolean | undefined;
};

export type GetDateListControlProps = (date: DateStringValue) => DateListControlProps;

type DateListPart = (
  name: "row" | "cell" | "control",
) => Pick<PickerControlProps, "class"> & { readonly style: JSX.CSSProperties | string | undefined };

type DateListBodyProps = {
  period: ListedPeriod;
  page: DateStringValue;
  format: DateLabelFormat<JSX.Element>;
  controlProps: GetDateListControlProps | undefined;
  settings: DateListSettings & { readonly unstyled?: boolean };
  part: DateListPart;
};

export function DateListBody(props: DateListBodyProps): JSX.Element {
  const context = useDatesContext();
  const today = createToday(() => props.page);
  const rows = createMemo(() => listRows(props.page, props.period));
  const controls = createMemo(() => {
    const bounds = {
      minDate: toDateString(props.settings.minDate),
      maxDate: toDateString(props.settings.maxDate),
    };
    return new Map(
      rows()
        .flat()
        .map((date) => {
          const given = props.controlProps?.(date);
          const disabled =
            given && "disabled" in given
              ? given.disabled
              : isOutOfBounds(date, props.period, bounds);
          return [date, { given, disabled }];
        }),
    );
  });
  const inTabOrder = createMemo(() => {
    const now = today();
    return dateInTabOrder({
      dates: [...controls().keys()],
      isDisabled: (date) => Boolean(controls().get(date)?.disabled),
      isSelected: (date) => Boolean(controls().get(date)?.given?.selected),
      isCurrent: (date) => now !== undefined && isSamePeriod(date, now, props.period),
    });
  });
  const isInTabOrder = (date: DateStringValue) => {
    const stop = inTabOrder();
    return stop !== undefined && isSamePeriod(date, stop, props.period);
  };
  const label = (date: DateStringValue) =>
    dateLabel(date, { format: props.format, locale: context.getLocale(props.settings.locale) });
  return (
    <tbody>
      <For each={rows()} keyed={false}>
        {(row) => (
          <tr {...props.part("row")}>
            <For each={row()} keyed={false}>
              {(date) => (
                <td
                  {...props.part("cell")}
                  data-with-spacing={props.settings.withCellSpacing ? "" : undefined}
                >
                  <PickerControl
                    size={props.settings.size}
                    fullWidth={props.settings.fullWidth}
                    unstyled={props.settings.unstyled}
                    {...props.part("control")}
                    {...controls().get(date())?.given}
                    disabled={controls().get(date())?.disabled}
                    tabindex={isInTabOrder(date()) ? 0 : -1}
                  >
                    {controls().get(date())?.given?.children ?? label(date())}
                  </PickerControl>
                </td>
              )}
            </For>
          </tr>
        )}
      </For>
    </tbody>
  );
}
