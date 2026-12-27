import type { JSX } from "@solidjs/web";
import { type Accessor, createMemo } from "solid-js";
import type { DataGridRowProps } from "#/src/types.ts";

type ReadOnceProps = {
  readonly from: DataGridRowProps | undefined;
  readonly children: (given: Accessor<DataGridRowProps>) => JSX.Element;
};

export function RowPropsReadOnce(props: ReadOnceProps): JSX.Element {
  const given = createMemo(() => props.from ?? {});
  return props.children(given);
}
