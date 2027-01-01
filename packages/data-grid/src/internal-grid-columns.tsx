import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { RowData } from "#/src/internal-table-core.ts";
import { utilityOf, widthOf } from "#/src/internal-utility-columns.ts";
import type { DataGridTable } from "#/src/types.ts";

type GridColumnsProps<Data extends RowData> = {
  readonly columns: ReturnType<DataGridTable<Data>["getVisibleLeafColumns"]>;
  readonly fillLast: boolean;
  readonly withBuffer: boolean;
};

export function GridColumns<Data extends RowData>(props: GridColumnsProps<Data>): JSX.Element {
  const fillColumnId = () =>
    props.fillLast
      ? props.columns.findLast((column) => utilityOf(column) === undefined)?.id
      : undefined;
  return (
    <colgroup>
      <For each={props.columns} keyed={(column) => column.id}>
        {(column) => (
          <col style={column().id === fillColumnId() ? undefined : { width: widthOf(column()) }} />
        )}
      </For>
      <Show when={props.withBuffer && props.columns.length > 0}>
        <col />
      </Show>
    </colgroup>
  );
}
