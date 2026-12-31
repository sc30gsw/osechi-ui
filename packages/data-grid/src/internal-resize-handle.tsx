import { createSideDrag } from "@osechi/core/authoring";
import type { ComponentProps, JSX } from "@solidjs/web";
import { createEffect } from "solid-js";
import type { ColumnResize } from "#/src/internal-column-resize.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridHeader } from "#/src/types.ts";

type ResizeHandleProps<Data extends RowData> = {
  readonly header: DataGridHeader<Data>;
  readonly part: (name: "resizeHandle") => Pick<ComponentProps<"div">, "class" | "style">;
  readonly resize: ColumnResize<Data>;
  readonly onFit: () => void;
};

export function ResizeHandle<Data extends RowData>(props: ResizeHandleProps<Data>): JSX.Element {
  const handle = props.part("resizeHandle");
  let element!: HTMLDivElement;
  let starts: ReturnType<ColumnResize<Data>["start"]> = [];
  const { ref, isActive } = createSideDrag(({ isFirst, isLast, isCanceled, right, hasMoved }) => {
    if (isFirst && element.parentElement)
      starts = props.resize.start(props.header, element.parentElement);
    if (isCanceled) {
      if (props.resize.isLive() && right !== 0) props.resize.commit(starts, 0);
      return;
    }
    if (!isLast) props.resize.move(starts, right);
    if (props.resize.isLive() ? hasMoved : isLast && right !== 0)
      props.resize.commit(starts, right);
  });
  createEffect(isActive, (active) => (active ? () => props.resize.end() : undefined));
  return (
    <div
      {...handle}
      ref={[
        ref,
        (made) => {
          element = made;
        },
      ]}
      data-resizing={props.header.column.getIsResizing() ? "" : undefined}
      onDblClick={() => props.onFit()}
    />
  );
}
