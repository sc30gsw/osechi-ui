import type { Gaps } from "#/spec/gaps.ts";

export const directionProviderGaps = {
  behaviour: {
    "DirectionProvider 1": {
      says: "initialDirection is the direction createDirection gives until the provider reads ltr or rtl in the dir of <html>",
      specifiedBy: "a TLA+ model, not yet written",
    },
    "DirectionProvider 2": {
      says: "with detectDirection the provider takes the dir of <html> after hydration and follows each later change of it, and with detectDirection={false} it keeps its own direction",
      specifiedBy: "a TLA+ model, not yet written",
    },
  },
} as const satisfies Gaps;

type Behaviour = (typeof directionProviderGaps)["behaviour"];

declare module "#/spec/gaps.ts" {
  interface BehaviourGapItems extends Behaviour {}
}
