import { callHandler } from "@osechi/core/authoring";
import { type Accessor, createMemo, merge, omit } from "solid-js";
import { createExpansionPresses, type ExpansionPressProps } from "#/src/internal-expansion.ts";
import type { Grid, GridParts } from "#/src/internal-grid.ts";
import { createPresses, type PressProps } from "#/src/internal-presses.ts";
import { createRowFocus } from "#/src/internal-row-focus.ts";
import { createRowMoves } from "#/src/internal-row-moves.ts";
import {
  createSelectionPresses,
  type SelectionPressProps,
} from "#/src/internal-selection-presses.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridCell, DataGridRow, DataGridRowProps } from "#/src/types.ts";

const gridFeatures = [
  createRowFocus,
  createRowMoves,
  createPresses,
  createExpansionPresses,
  createSelectionPresses,
] as const;

export type GridFeatureProps<Data extends RowData> = {
  /** Gives attributes and handlers to a row. Its handlers run before the grid's own, such as `onRowClick`. */
  getRowProps?: (row: DataGridRow<Data>) => DataGridRowProps | undefined;
} & PressProps<Data> &
  ExpansionPressProps &
  SelectionPressProps;

function isKeyTaken(event: Event): boolean {
  return (
    event.type === "keydown" && (event.defaultPrevented || event.target !== event.currentTarget)
  );
}

export type GridAttributes<Data extends RowData> = ReturnType<typeof createGridAttributes<Data>>;

export function createGridAttributes<Data extends RowData>(
  grid: Grid<Data, GridFeatureProps<Data>>,
) {
  const features: readonly GridParts<Data>[] = gridFeatures.map((create) => create<Data>(grid));
  const joined = <Of extends object>(given: Accessor<Of>, parts: readonly Of[]): Of => {
    const names = new Set(parts.flatMap(Object.keys).filter((name) => name.startsWith("on")));
    const handlers = [...names].map((name) => [
      name,
      (event: Event) => {
        callHandler(Reflect.get(given(), name), event);
        if (isKeyTaken(event)) return;
        for (const part of parts) callHandler(Reflect.get(part, name), event);
      },
    ]);
    return merge(given, ...parts, Object.fromEntries(handlers)) as Of;
  };
  return {
    ofRow: (row: Accessor<DataGridRow<Data>>) => {
      const given = createMemo(() => grid.props.getRowProps?.(row()) ?? {});
      const parts = features.flatMap((feature) => feature.row?.(row) ?? []);
      return {
        attributes: joined(() => omit(given(), "class", "style"), parts),
        given,
      };
    },
    ofCell: (cell: Accessor<DataGridCell<Data>>) => {
      const parts = features.flatMap((feature) => feature.cell?.(cell) ?? []);
      return joined(() => ({}), parts);
    },
  };
}
