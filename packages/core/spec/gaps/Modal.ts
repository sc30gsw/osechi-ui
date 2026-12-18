import type { Gaps } from "#/spec/gaps.ts";

export const modalGaps = {
  parity: {
    "step 13": "Modal",
  },
  behaviour: {
    "Modal 2": {
      says: "closeOnEscape and closeOnClickOutside: closeOnEscape={false} keeps the Modal open on Escape",
      specifiedBy: "a TLA+ model, not yet written",
    },
  },
} as const satisfies Gaps;

type Parity = (typeof modalGaps)["parity"];
type Behaviour = (typeof modalGaps)["behaviour"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
  interface BehaviourGapItems extends Behaviour {}
}
