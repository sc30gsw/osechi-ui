import { type OsechiProviderProps } from "@osechi/core";
import { type Accessor, isWrappable } from "solid-js";

export { type JSX } from "@solidjs/web";
export { isWrappable as isHeld } from "solid-js";

export function holds(read: Accessor<unknown>): boolean {
  return isWrappable(read());
}

export type Held = OsechiProviderProps;
