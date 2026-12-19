import type { Gaps } from "#/spec/gaps.ts";

export const stackGaps = {
  parity: {
    "Stack 1":
      "--stack-gap, --stack-align and --stack-justify on the root, under the reference's names",
  },
} as const satisfies Gaps;

type Parity = (typeof stackGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
