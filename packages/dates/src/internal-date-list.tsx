import type { JSX } from "@solidjs/web";
import { callHandler } from "@osechi/core/authoring";
import { createMemo, For } from "solid-js";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { givenListControl } from "#/src/internal-given-controls.ts";
import { dateLabel } from "#/src/internal-labels.ts";
import { useLevelFocus } from "#/src/internal-level-focus.tsx";
import { listRows } from "#/src/internal-lists.ts";
import { isSamePeriod } from "#/src/internal-periods.ts";
import type { ShownList } from "#/src/internal-shown-list.tsx";
import { useTabIndex } from "#/src/internal-tab-index.tsx";
import { createTabStop } from "#/src/internal-tab-stop.ts";
import { createToday } from "#/src/internal-today.ts";
import { PickerControl, type PickerControlProps } from "#/src/PickerControl.tsx";
import { toDateString } from "#/src/to-date-string.ts";
import type { DateStringValue, DateValue } from "#/src/types.ts";

export type DateListControlProps = PickerControlProps & {
  readonly [attribute: `data-${string}`]: string | number | boolean | undefined;
};

export type GetDateListControlProps = (date: DateStringValue) => DateListControlProps | undefined;

export type StyledPart = Pick<PickerControlProps, "class"> & {
  readonly style: JSX.CSSProperties | string | undefined;
};

type DateListBodyProps = {
  list: ShownList;
  page: DateStringValue;
  settings: {
    readonly minDate?: DateValue;
    readonly maxDate?: DateValue;
    readonly locale?: string;
    readonly withCellSpacing?: boolean;
    readonly fullWidth?: boolean;
    readonly size?: PickerControlProps["size"];
    readonly unstyled?: boolean;
  };
};

export function DateListBody(props: DateListBodyProps): JSX.Element {
  const context = useDatesContext();
  const focus = useLevelFocus();
  const rows = createMemo(() => listRows(props.page, props.list.period));
  const controls = createMemo(() => {
    const bounds = {
      minDate: toDateString(props.settings.minDate),
      maxDate: toDateString(props.settings.maxDate),
    };
    return new Map(
      rows()
        .flat()
        .map((date) => [
          date,
          givenListControl(date, props.list.period, bounds, props.list.controlProps),
        ]),
    );
  });
  const tabStop = createTabStop({
    dates: () => [...controls().keys()],
    controls,
    today: createToday(() => props.page),
    period: () => props.list.period,
  });
  const tabIndex = useTabIndex();
  const isInTabOrder = (date: DateStringValue) => {
    const stop = tabStop();
    return stop !== undefined && isSamePeriod(date, stop, props.list.period);
  };
  const label = (date: DateStringValue) =>
    dateLabel(date, {
      format: props.list.format,
      locale: context.getLocale(props.settings.locale),
    });
  return (
    <tbody ref={(body) => focus?.draw({ body, rows })}>
      <For each={rows()} keyed={false}>
        {(row) => (
          <tr {...props.list.part("row")}>
            <For each={row()} keyed={false}>
              {(date) => (
                <td
                  {...props.list.part("cell")}
                  data-with-spacing={props.settings.withCellSpacing ? "" : undefined}
                >
                  <PickerControl
                    size={props.settings.size}
                    fullWidth={props.settings.fullWidth}
                    unstyled={props.settings.unstyled}
                    {...props.list.part("control")}
                    {...controls().get(date())}
                    tabindex={tabIndex(isInTabOrder(date()))}
                    onClick={(event) => {
                      callHandler(controls().get(date())?.onClick, event);
                      props.list.pick(date());
                    }}
                    onMouseEnter={(event) => {
                      callHandler(controls().get(date())?.onMouseEnter, event);
                      if (!controls().get(date())?.disabled) props.list.point(event, date());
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
