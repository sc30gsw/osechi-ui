import type { JSX } from "@solidjs/web";
import { createMemo, For, Show } from "solid-js";
import { rendersSomething } from "#/src/renders-something.ts";
import { TableCaption } from "#/src/TableCaption.tsx";
import { TableTbody } from "#/src/TableTbody.tsx";
import { TableTd } from "#/src/TableTd.tsx";
import { TableTfoot } from "#/src/TableTfoot.tsx";
import { TableTh } from "#/src/TableTh.tsx";
import { TableThead } from "#/src/TableThead.tsx";
import { TableTr } from "#/src/TableTr.tsx";

/** @public */
export type TableData = {
  /** The cells of the one row of the header. */
  head?: JSX.Element[];
  /** The rows of the body, each a list of its cells. */
  body?: JSX.Element[][];
  /** The cells of the one row of the footer. */
  foot?: JSX.Element[];
  /** The caption of the table. */
  caption?: JSX.Element;
};

/** @public */
export type TableDataRendererProps = {
  /** The content to render as the parts of the table around it. */
  data: TableData | undefined;
};

function HeadingRow(props: { readonly cells: JSX.Element[] }) {
  return (
    <TableTr>
      <For each={props.cells} keyed={false}>
        {(cell) => <TableTh scope="col">{cell()}</TableTh>}
      </For>
    </TableTr>
  );
}

/** @public */
export function TableDataRenderer(props: TableDataRendererProps) {
  const data = createMemo<TableData>(() => props.data ?? {});
  return (
    <>
      <Show when={rendersSomething(data().caption)}>
        <TableCaption>{data().caption}</TableCaption>
      </Show>
      <Show when={data().head}>
        {(head) => (
          <TableThead>
            <HeadingRow cells={head()} />
          </TableThead>
        )}
      </Show>
      <Show when={data().body}>
        {(body) => (
          <TableTbody>
            <For each={body()} keyed={false}>
              {(row) => (
                <TableTr>
                  <For each={row()} keyed={false}>
                    {(cell) => <TableTd>{cell()}</TableTd>}
                  </For>
                </TableTr>
              )}
            </For>
          </TableTbody>
        )}
      </Show>
      <Show when={data().foot}>
        {(foot) => (
          <TableTfoot>
            <HeadingRow cells={foot()} />
          </TableTfoot>
        )}
      </Show>
    </>
  );
}
