import { flush } from "solid-js";
import type { Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

export function controllerOf<Multiple extends boolean = false>(
  { exports, inside }: Rendered,
  options?: Library.AccordionOptions<Multiple>,
) {
  const { createAccordion } = exports as unknown as typeof Library;
  return inside(() => createAccordion<Multiple>(options));
}

export function commanded(command: () => void): void {
  command();
  flush();
}
