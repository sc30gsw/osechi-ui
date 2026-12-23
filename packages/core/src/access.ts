import type { MaybeAccessor } from "@osechi/primitives";
import type { Accessor } from "solid-js";

export function access<T>(value: MaybeAccessor<T>): T {
  return typeof value === "function" ? (value as Accessor<T>)() : value;
}
