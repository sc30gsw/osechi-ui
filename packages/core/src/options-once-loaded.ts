import { type Accessor, createMemo } from "solid-js";

export function createOptionsOnceLoaded<Props extends object>(
  props: Props,
): Accessor<readonly unknown[]> {
  return createMemo<readonly unknown[]>(
    (loaded) =>
      loaded ??
      (Object.keys(props) as (keyof Props)[])
        .filter((name) => name !== "children")
        .map((name) => props[name]),
  );
}
