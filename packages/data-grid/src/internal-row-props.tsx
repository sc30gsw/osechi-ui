import type { JSX } from "@solidjs/web";
import { type Accessor, createMemo } from "solid-js";
import type { DataGridRowProps } from "#/src/types.ts";

type GivenRowPropsProps = {
  readonly from: DataGridRowProps | undefined;
  readonly children: (given: Accessor<DataGridRowProps>) => JSX.Element;
};

/** Reads the props an app gives a row once for each change of them, however many attributes take from them. */
export function GivenRowProps(props: GivenRowPropsProps): JSX.Element {
  const given = createMemo(() => props.from ?? {});
  return props.children(given);
}
