import type { ComponentProps, JSX } from "@solidjs/web";
import { Show } from "solid-js";
import type { RowOrder } from "#/src/internal-row-order.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridRow } from "#/src/types.ts";

type RowHandleProps<Data extends RowData> = {
  readonly row: DataGridRow<Data>;
  readonly label: string;
  readonly order: RowOrder<Data>;
  readonly part: (name: "dragHandle") => Pick<ComponentProps<"button">, "class" | "style">;
};

function GripIcon(): JSX.Element {
  return (
    <svg aria-hidden="true" fill="currentColor" height="1em" viewBox="0 0 16 16" width="1em">
      <path d="M5 3h2v2H5zM9 3h2v2H9zM5 7h2v2H5zM9 7h2v2H9zM5 11h2v2H5zM9 11h2v2H9z" />
    </svg>
  );
}

function MovableRowHandle<Data extends RowData>(props: RowHandleProps<Data>): JSX.Element {
  let element!: HTMLButtonElement;
  const moves = props.order.items.handle(() => props.row.id);
  props.order.items.join(
    () => props.row.id,
    () => element.closest("tr"),
  );
  return (
    <button
      {...props.part("dragHandle")}
      ref={(button) => {
        element = button;
      }}
      aria-label={props.label}
      data-row-handle=""
      type="button"
      onClick={(event) => event.stopPropagation()}
      onDblClick={(event) => event.stopPropagation()}
      onKeyDown={moves.onKeyDown}
      onPointerDown={moves.onPointerDown}
    >
      <GripIcon />
    </button>
  );
}

export function RowHandle<Data extends RowData>(props: RowHandleProps<Data>): JSX.Element {
  return (
    <Show when={props.order.canMove(props.row)}>
      <MovableRowHandle {...props} />
    </Show>
  );
}
