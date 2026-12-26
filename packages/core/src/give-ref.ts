import { applyRef } from "@solidjs/web";

export function giveRef<Target extends Element>(ref: unknown, element: Target): void {
  if (ref) applyRef(ref as (element: Target) => void, element);
}
