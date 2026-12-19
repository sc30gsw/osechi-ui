import type { Gaps } from "#/spec/gaps.ts";

export const accordionGaps = {
  behaviour: {
    "Accordion 1": {
      says: "a press opens one item at most unless multiple, and with disableCollapse the open item stays open",
      specifiedBy: "verify-formal-accordion",
    },
    "Accordion 3": {
      says: "ArrowDown, ArrowUp, Home and End move focus among the enabled controls, wrapping only with loop",
      specifiedBy: "verify-formal-accordion",
    },
  },
} as const satisfies Gaps;

type Behaviour = (typeof accordionGaps)["behaviour"];

declare module "#/spec/gaps.ts" {
  interface BehaviourGapItems extends Behaviour {}
}
