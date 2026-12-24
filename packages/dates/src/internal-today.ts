import { type Accessor, createMemo } from "solid-js";
import { platformTemporal } from "#/src/internal-temporal.ts";

export function createToday(): Accessor<string | undefined> {
  return createMemo<string | undefined>(() => platformTemporal().Now.plainDateISO().toString(), {
    ssrSource: "client",
    loadingValue: undefined,
  });
}
