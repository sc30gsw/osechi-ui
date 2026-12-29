import { type Accessor, createMemo } from "solid-js";

export function createOptionsOnceLoaded<Props extends object>(props: Props): Accessor<true> {
  return createMemo<true>((loaded) => {
    if (loaded === undefined) {
      for (const name of Object.keys(props) as (keyof Props)[]) {
        if (name !== "children") Reflect.get(props, name);
      }
    }
    return true;
  });
}
