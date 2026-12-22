import type { Gaps } from "#/spec/gaps.ts";

export const stackGaps = {
  parity: {
    "Stack 2":
      "a function given the props reads the default of gap, align and justify, and unstyled keeps their default variables",
    "Stack 3": "null and an empty string inside another Stack take the outer Stack's value",
  },
} as const satisfies Gaps;

type Parity = (typeof stackGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
