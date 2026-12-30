import { timerLook } from "#/spec/look/Timer.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { timerSpec } from "#/spec/Timer.ts";

export const timerRows = {
  Timer: { function: { written: timerSpec }, look: { written: timerLook } },
  TimerControl: { coveredBy: "Timer" },
  TimerSegment: { coveredBy: "Timer" },
  TimerSeparator: { coveredBy: "Timer" },
} as const satisfies RegistryRows;

type Own = typeof timerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
