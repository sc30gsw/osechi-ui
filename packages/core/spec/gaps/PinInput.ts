import type { Gaps } from "#/spec/gaps.ts";

export const pinInputGaps = {
  behaviour: {
    "PinInput 1": {
      says: "in every order of typing, keys, pastes, writes and form resets, the cells of a PinInput show the code its app holds, the focus stays among them, and a full code is told complete once",
      specifiedBy: "verify-formal-pin-input",
    },
  },
} as const satisfies Gaps;

type Behaviour = (typeof pinInputGaps)["behaviour"];

declare module "#/spec/gaps.ts" {
  interface BehaviourGapItems extends Behaviour {}
}
