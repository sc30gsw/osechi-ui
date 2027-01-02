import { Checkbox, type CheckboxProps, Radio } from "@osechi/core";
import { besideTheTheme } from "@osechi/core/authoring";
import type { ComponentProps, JSX } from "@solidjs/web";
import { createMemo, Match, omit, Show, Switch, untrack } from "solid-js";
import { ExpandToggle } from "#/src/internal-expand-toggle.tsx";
import { labelOf } from "#/src/internal-labels.ts";
import { RowHandle } from "#/src/internal-row-handle.tsx";
import type { RowOrder } from "#/src/internal-row-order.ts";
import { selectRow } from "#/src/internal-row-selection.ts";
import {
  row_getIsSomeSelected,
  type RowData,
  type Table,
  table_getIsAllPageRowsSelected,
} from "#/src/internal-table-core.ts";
import type { UtilityColumn } from "#/src/internal-utility-columns.ts";
import type { DataGridLabels, DataGridRow, DataGridFeatures } from "#/src/types.ts";

export type UtilityLook = {
  readonly labels: Partial<DataGridLabels> | undefined;
  readonly part: (
    name:
      | "dragHandle"
      | "expandIcon"
      | "headerLabel"
      | "rowNumber"
      | "selectAllCheckbox"
      | "selectionCheckbox"
      | "selectionControl",
  ) => Pick<ComponentProps<"div">, "class" | "style">;
  readonly unstyled: boolean | undefined;
};

type UtilityHeaderProps<Data extends RowData> = UtilityLook & {
  readonly name: UtilityColumn;
  readonly table: Table<DataGridFeatures, Data>;
};

type UtilityCellProps<Data extends RowData> = UtilityLook & {
  readonly name: UtilityColumn;
  readonly row: DataGridRow<Data>;
  readonly number: number | undefined;
  readonly order: RowOrder<Data>;
};

const controlSize = "var(--data-grid-control-size)";

function controlPart(look: UtilityLook) {
  const given = untrack(() => look.part("selectionControl"));
  return {
    attributes: omit(given, "class", "style"),
    get class() {
      return given.class;
    },
    get style() {
      return typeof given.style === "object" ? given.style : undefined;
    },
  };
}

function selectsSeveral<Data extends RowData>({ options }: Table<DataGridFeatures, Data>): boolean {
  return options.enableMultiRowSelection !== false;
}

function SelectAllBox<Data extends RowData>(props: UtilityHeaderProps<Data>): JSX.Element {
  const isAll = createMemo(() => table_getIsAllPageRowsSelected(props.table));
  const control = controlPart(props);
  return (
    <div {...props.part("selectAllCheckbox")}>
      <Checkbox
        {...besideTheTheme({ input: control.attributes })}
        aria-label={labelOf(props.labels, "selectAll")}
        checked={isAll()}
        classes={{ input: control.class }}
        indeterminate={!isAll() && props.table.getIsSomePageRowsSelected()}
        onChange={(event) => props.table.toggleAllPageRowsSelected(event.currentTarget.checked)}
        size={controlSize}
        styles={{ input: control.style }}
        unstyled={props.unstyled}
      />
    </div>
  );
}

function SelectRowBox<Data extends RowData>(props: UtilityCellProps<Data>): JSX.Element {
  const isSelected = () => props.row.getIsSelected();
  const control = controlPart(props);
  let withShift = false;
  const box = {
    get "aria-label"() {
      return labelOf(props.labels, "selectRow");
    },
    get checked() {
      return isSelected();
    },
    get disabled() {
      return !props.row.getCanSelect();
    },
    get unstyled() {
      return props.unstyled;
    },
    onChange: ({ currentTarget }) => {
      selectRow(props.row, { checked: currentTarget.checked, shiftKey: withShift });
    },
    onClick: (event) => {
      event.stopPropagation();
      withShift = event.shiftKey;
    },
    onDblClick: (event) => event.stopPropagation(),
    size: controlSize,
  } satisfies CheckboxProps;
  return (
    <div {...props.part("selectionCheckbox")}>
      <Show
        when={selectsSeveral(props.row.table)}
        fallback={
          <Radio
            {...box}
            {...besideTheTheme({ radio: control.attributes })}
            classes={{ radio: control.class }}
            styles={{ radio: control.style }}
          />
        }
      >
        <Checkbox
          {...box}
          {...besideTheTheme({ input: control.attributes })}
          classes={{ input: control.class }}
          indeterminate={!isSelected() && row_getIsSomeSelected(props.row)}
          styles={{ input: control.style }}
        />
      </Show>
    </div>
  );
}

export function UtilityHeader<Data extends RowData>(props: UtilityHeaderProps<Data>): JSX.Element {
  return (
    <Switch>
      <Match when={props.name === "rowNumber"}>
        <div {...props.part("rowNumber")}>
          <span {...props.part("headerLabel")}>{labelOf(props.labels, "rowNumber")}</span>
        </div>
      </Match>
      <Match when={props.name === "select" && selectsSeveral(props.table)}>
        <SelectAllBox {...props} />
      </Match>
    </Switch>
  );
}

export function UtilityCell<Data extends RowData>(props: UtilityCellProps<Data>): JSX.Element {
  return (
    <Switch>
      <Match when={props.name === "rowNumber"}>
        <div {...props.part("rowNumber")}>{props.number}</div>
      </Match>
      <Match when={props.name === "select"}>
        <SelectRowBox {...props} />
      </Match>
      <Match when={props.name === "reorder"}>
        <RowHandle
          label={labelOf(props.labels, "dragToReorder")}
          order={props.order}
          part={props.part}
          row={props.row}
        />
      </Match>
      <Match when={props.name === "expand" && props.row.getCanExpand()}>
        <ExpandToggle labels={props.labels} look={props.part("expandIcon")} row={props.row} />
      </Match>
    </Switch>
  );
}
