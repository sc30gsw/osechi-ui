import type { SplitterOptions } from "#/src/types.ts";

/** The options with callbacks that write each call, by a short name, into `calls`. */
export function tellingCalls(options: SplitterOptions, calls: unknown[][]): SplitterOptions {
  return {
    onSizeChange: (sizes) => calls.push(["sizes", ...sizes]),
    onResizeStart: (index) => calls.push(["start", index]),
    onResizeEnd: (index, sizes) => calls.push(["end", index, ...sizes]),
    onCollapseChange: (index, collapsed) => calls.push(["collapsed", index, collapsed]),
    ...options,
  };
}
