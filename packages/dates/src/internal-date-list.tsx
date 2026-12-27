import type { JSX } from "@solidjs/web";
import { callHandler } from "@osechi/core/authoring";
import { createMemo, For } from "solid-js";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { useCalendarLink } from "#/src/internal-calendar-link.tsx";
import { givenListControl } from "#/src/internal-given-controls.ts";
import { dateLabel } from "#/src/internal-labels.ts";
import { useLevelFocus } from "#/src/internal-level-focus.tsx";
import { type ListedPeriod, listRows } from "#/src/internal-lists.ts";
import { isSamePeriod } from "#/src/internal-periods.ts";
import { createTabStop } from "#/src/internal-tab-stop.ts";
import { createToday } from "#/src/internal-today.ts";
import { PickerControl, type PickerControlProps } from "#/src/PickerControl.tsx";
import { toDateString } from "#/src/to-date-string.ts";
import type { DateLabelFormat, DateStringValue, DateValue } from "#/src/types.ts";

export type DateListControlProps = PickerControlProps & {
  readonly [attribute: `data-${string}`]: string | number | boolean | undefined;
};

export type GetDateListControlProps = (date: DateStringValue) => DateListControlProps | undefined;

export type StyledPart = Pick<PickerControlProps, "class"> & {
  readonly style: JSX.CSSProperties | string | undefined;
};

type DateListBodyProps = {
  period: ListedPeriod;
  page: DateStringValue;
  format: DateLabelFormat<JSX.Element>;
  controlProps: GetDateListControlProps | undefined;
  settings: {
    readonly minDate?: DateValue;
    readonly maxDate?: DateValue;
    readonly locale?: string;
    readonly withCellSpacing?: boolean;
    readonly fullWidth?: boolean;
    readonly size?: PickerControlProps["size"];
    readonly unstyled?: boolean;
  };
  part: (name: "row" | "cell" | "control") => StyledPart;
};

export function DateListBody(props: DateListBodyProps): JSX.Element {
  const context = useDatesContext();
  const focus = useLevelFocus();
  const calendar = useCalendarLink();
  const rows = createMemo(() => listRows(props.page, props.period));
  const controls = createMemo(() => {
    const bounds = {
      minDate: toDateString(props.settings.minDate),
      maxDate: toDateString(props.settings.maxDate),
    };
    return new Map(
      rows()
        .flat()
        .map((date) => [date, givenListControl(date, props.period, bounds, props.controlProps)]),
    );
  });
  const tabStop = createTabStop({
    dates: () => [...controls().keys()],
    controls,
    today: createToday(() => props.page),
    period: () => props.period,
  });
  const isInTabOrder = (date: DateStringValue) => {
    const stop = tabStop();
    return stop !== undefined && isSamePeriod(date, stop, props.period);
  };
  const label = (date: DateStringValue) =>
    dateLabel(date, { format: props.format, locale: context.getLocale(props.settings.locale) });
  return (
    <tbody ref={(body) => focus?.draw({ body, rows })}>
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
                    {...controls().get(date())}
                    tabindex={isInTabOrder(date()) ? 0 : -1}
                    onClick={(event) => {
                      callHandler(controls().get(date())?.onClick, event);
                      calendar?.pick(date());
                    }}
                    onMouseEnter={(event) => {
                      callHandler(controls().get(date())?.onMouseEnter, event);
                      if (!controls().get(date())?.disabled) calendar?.point(event, date());
                    }}
                    onKeyDown={(event) => {
                      callHandler(controls().get(date())?.onKeyDown, event);
                      focus?.press(event, date());
                    }}
                  >
                    {controls().get(date())?.children ?? label(date())}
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
