import type { Gaps } from "#/spec/gaps.ts";

export const transitionGaps = {
  behaviour: {
    "Transition 1": {
      says: "in every order of toggles, delays, frames and durations, a Transition calls each handler once per side it reaches and settles on what mounted says",
      specifiedBy: "verify-formal-transition",
    },
  },
} as const satisfies Gaps;

type Behaviour = (typeof transitionGaps)["behaviour"];

declare module "#/spec/gaps.ts" {
  interface BehaviourGapItems extends Behaviour {}
}
