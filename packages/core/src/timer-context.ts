import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { TimerController } from "#/src/create-timer.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type TimerPart = "segment" | "separator" | "control";

type TimerContextValue = {
  readonly controller: () => TimerController;
  readonly carried: Carrier<TimerPart>;
};

export const TimerContext = createContext<TimerContextValue | null>(null);

export const useTimer = requiredContext(TimerContext, "Timer");
