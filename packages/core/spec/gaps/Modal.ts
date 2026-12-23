import type { Gaps } from "#/spec/gaps.ts";

export const modalGaps = {
  parity: {
    "step 13": "Modal",
    "Modal 3": "withinPortal is true unless given",
    "Modal 4": "one Escape closes the top Modal of each Modal.Stack",
    "Modal 5":
      "Modal and Modal.Root take hiddenFrom, visibleFrom, lightHidden, darkHidden and display",
  },
  behaviour: {
    "Modal 2": {
      says: "closeOnEscape and closeOnClickOutside: closeOnEscape={false} keeps the Modal open on Escape",
      specifiedBy: "verify-formal-modal",
    },
  },
} as const satisfies Gaps;

type Parity = (typeof modalGaps)["parity"];
type Behaviour = (typeof modalGaps)["behaviour"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
  interface BehaviourGapItems extends Behaviour {}
}
