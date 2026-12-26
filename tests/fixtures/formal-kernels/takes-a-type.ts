import { type Accessor, isWrappable } from "solid-js";

export function holds(read: Accessor<unknown>): boolean {
  return isWrappable(read());
}
