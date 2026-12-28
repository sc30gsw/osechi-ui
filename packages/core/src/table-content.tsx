import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { rendersSomething } from "#/src/renders-something.ts";
import { type TableData, TableDataRenderer } from "#/src/table-data-renderer.tsx";

type TableContentProps = {
  readonly data: TableData | undefined;
  readonly children: JSX.Element;
};

export function TableContent(props: TableContentProps) {
  const own = children(() => props.children);
  return (
    <Show when={rendersSomething(own())} fallback={<TableDataRenderer data={props.data} />}>
      {own()}
    </Show>
  );
}
