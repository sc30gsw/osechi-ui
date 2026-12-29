import { statLook } from "#/spec/look/Stat.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { statSpec } from "#/spec/Stat.ts";

export const statRows = {
  Stat: { function: { written: statSpec }, look: { written: statLook } },
  StatCountdown: { coveredBy: "Stat" },
  StatDiff: { coveredBy: "Stat" },
  StatIcon: { coveredBy: "Stat" },
  StatLabel: { coveredBy: "Stat" },
  StatValue: { coveredBy: "Stat" },
} as const satisfies RegistryRows;

type Own = typeof statRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
