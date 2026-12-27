import { createContext, useContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { TimerController } from "#/src/create-timer.ts";

export type TimerPart = "segment" | "separator" | "control";

type TimerContextValue = {
  readonly controller: () => TimerController;
  readonly carried: Carrier<TimerPart>;
};

export const TimerContext = createContext<TimerContextValue | null>(null);

export function useTimer(part: string): TimerContextValue {
  const context = useContext(TimerContext);
  if (context === null) throw new Error(`${part} must be rendered inside Timer.`);
  return context;
}
