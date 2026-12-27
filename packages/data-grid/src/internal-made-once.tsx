import type { JSX } from "@solidjs/web";
import { untrack } from "solid-js";

type MadeOnceProps<Made> = {
  readonly make: () => Made;
  readonly children: (made: Made) => JSX.Element;
};

export function MadeOnce<Made>(props: MadeOnceProps<Made>): JSX.Element {
  const made = untrack(() => props.make());
  return props.children(made);
}
