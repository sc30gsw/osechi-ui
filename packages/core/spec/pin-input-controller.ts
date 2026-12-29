import { createRoot, flush } from "solid-js";
import type { Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

export function controllerOf({ exports }: Rendered, options: Library.PinInputOptions) {
  const { createPinInput } = exports as unknown as typeof Library;
  return createRoot(() => createPinInput(options));
}

export function commanded(command: () => void) {
  command();
  flush();
}
