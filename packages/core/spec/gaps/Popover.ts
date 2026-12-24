import type { Gaps } from "#/spec/gaps.ts";

export const popoverGaps = {
  parity: {
    "Popover 1": "the written spec of Popover",
  },
} as const satisfies Gaps;

type Parity = (typeof popoverGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
