import type { Gaps } from "#/spec/gaps.ts";

export const groupGaps = {
  parity: {
    "Group 2":
      "with unstyled, grow keeps --group-child-width on the root and drops only the rule that reads it",
  },
} as const satisfies Gaps;

type Parity = (typeof groupGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
