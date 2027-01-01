import type { ComponentProps, JSX } from "@solidjs/web";
import { createEffect, Show } from "solid-js";
import type { RowOrder } from "#/src/internal-row-order.ts";
import type { RowData } from "#/src/internal-table-core.ts";

type RowHandleProps<Data extends RowData> = {
  readonly id: string;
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
  const moves = props.order.items.handle(() => props.id);
  createEffect(
    () => props.id,
    (id) => {
      const row = element.closest("tr");
      return row ? props.order.items.join(id, row) : undefined;
    },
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
    <Show when={props.order.canMove()}>
      <MovableRowHandle {...props} />
    </Show>
  );
}
