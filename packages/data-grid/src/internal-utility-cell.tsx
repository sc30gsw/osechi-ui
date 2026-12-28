import { Checkbox, type CheckboxProps, Radio } from "@osechi/core";
import type { ComponentProps, JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { createMemo, Show } from "solid-js";
import { selectRow } from "#/src/internal-row-selection.ts";
import {
  row_getIsSomeSelected,
  type RowData,
  type Table,
  table_getIsAllRowsSelected,
} from "#/src/internal-table-core.ts";
import type { UtilityColumn } from "#/src/internal-utility-columns.ts";
import type { DataGridLabels, DataGridRow, DataGridFeatures } from "#/src/types.ts";

const look = stylex.create({
  hitArea: {
    "::before": {
      content: '""',
      insetBlock: "calc(-1 * var(--data-grid-selection-hit-area))",
      insetInlineEnd: 0,
      insetInlineStart: "calc(-1 * var(--data-grid-selection-hit-area))",
      position: "absolute",
    },
  },
});

export type UtilityLook = {
  readonly labels: Partial<DataGridLabels> | undefined;
  readonly part: (
    name: "headerLabel" | "rowNumber" | "selectAllCheckbox" | "selectionCheckbox",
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
  readonly index: number;
};

const controlSize = "var(--data-grid-control-size)";

function hitAreaOf({ unstyled }: UtilityLook): string | undefined {
  return unstyled ? undefined : stylex.props(look.hitArea).className;
}

function selectsSeveral<Data extends RowData>({ options }: Table<DataGridFeatures, Data>): boolean {
  return options.enableMultiRowSelection !== false;
}

function SelectAllBox<Data extends RowData>(props: UtilityHeaderProps<Data>): JSX.Element {
  const isAll = createMemo(() => table_getIsAllRowsSelected(props.table));
  return (
    <div {...props.part("selectAllCheckbox")}>
      <Checkbox
        aria-label={props.labels?.selectAll ?? "Select all rows"}
        checked={isAll()}
        classes={{ input: hitAreaOf(props) }}
        indeterminate={!isAll() && props.table.getIsSomeRowsSelected()}
        onChange={(event) => props.table.toggleAllRowsSelected(event.currentTarget.checked)}
        size={controlSize}
        unstyled={props.unstyled}
      />
    </div>
  );
}

function SelectRowBox<Data extends RowData>(props: UtilityCellProps<Data>): JSX.Element {
  const isSelected = () => props.row.getIsSelected();
  let withShift = false;
  const box = {
    get "aria-label"() {
      return props.labels?.selectRow ?? "Select row";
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
        fallback={<Radio {...box} classes={{ radio: hitAreaOf(props) }} />}
      >
        <Checkbox
          {...box}
          classes={{ input: hitAreaOf(props) }}
          indeterminate={!isSelected() && row_getIsSomeSelected(props.row)}
        />
      </Show>
    </div>
  );
}

export function UtilityHeader<Data extends RowData>(props: UtilityHeaderProps<Data>): JSX.Element {
  return (
    <Show
      when={props.name === "select"}
      fallback={
        <div {...props.part("rowNumber")}>
          <span {...props.part("headerLabel")}>{props.labels?.rowNumber ?? "#"}</span>
        </div>
      }
    >
      <Show when={selectsSeveral(props.table)}>
        <SelectAllBox {...props} />
      </Show>
    </Show>
  );
}

export function UtilityCell<Data extends RowData>(props: UtilityCellProps<Data>): JSX.Element {
  return (
    <Show
      when={props.name === "select"}
      fallback={<div {...props.part("rowNumber")}>{props.index + 1}</div>}
    >
      <SelectRowBox {...props} />
    </Show>
  );
}
