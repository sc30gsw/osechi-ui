import { createRoot, getOwner } from "solid-js";

export function inOwnRoot<T>(create: () => T): T {
  return getOwner() ? createRoot(create, { transparent: true }) : create();
}
