import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import type { DataGridTable } from "#/src/types.ts";
import type { RowData } from "#/src/internal-table-core.ts";

type GridColumnsProps<Data extends RowData> = {
  readonly columns: ReturnType<DataGridTable<Data>["getVisibleLeafColumns"]>;
};

export function GridColumns<Data extends RowData>(props: GridColumnsProps<Data>): JSX.Element {
  const takesTheRest = (index: number) => index === props.columns.length - 1;
  return (
    <colgroup>
      <For each={props.columns} keyed={(column) => column.id}>
        {(column, index) => (
          <col style={takesTheRest(index()) ? undefined : { width: `${column().getSize()}px` }} />
        )}
      </For>
    </colgroup>
  );
}
