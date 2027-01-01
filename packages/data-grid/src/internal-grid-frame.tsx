import type { JSX } from "@solidjs/web";
import { type ComponentProps, Show } from "solid-js";
import { DataGridContext, useDataGrid } from "#/src/internal-data-grid-context.ts";
import { DockRoom } from "#/src/internal-dock-room.tsx";
import { createSlots, type GridSlots } from "#/src/internal-slots.tsx";

type InTheGridProps = {
  readonly value: ComponentProps<typeof DataGridContext>["value"];
  readonly given: JSX.Element;
  readonly children: (slots: GridSlots) => JSX.Element;
};

export function InTheGrid(props: InTheGridProps): JSX.Element {
  const Filled = () => props.children(createSlots(() => props.given));
  return (
    <DataGridContext value={props.value}>
      <Filled />
    </DataGridContext>
  );
}

type GridPiecesProps = { readonly slots: GridSlots; readonly children: JSX.Element };

export function GridPieces(props: GridPiecesProps): JSX.Element {
  return (
    <>
      {props.slots.floating ? undefined : props.slots.selectionBar}
      {props.slots.toolbars}
      {props.children}
      {props.slots.others}
    </>
  );
}

type FloatingPieceProps = { readonly slots: GridSlots; readonly unstyled: boolean | undefined };

export function FloatingPiece(props: FloatingPieceProps): JSX.Element {
  const grid = useDataGrid("DataGrid");
  const docked = () =>
    props.slots.docks && !props.unstyled && grid.selectedCount > 0 && props.slots.selectionBar;
  return (
    <>
      {props.slots.floating ? props.slots.selectionBar : undefined}
      <Show when={docked()} keyed>
        <DockRoom />
      </Show>
    </>
  );
}
