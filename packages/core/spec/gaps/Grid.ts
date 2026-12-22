import type { Gaps } from "#/spec/gaps.ts";

export const gridGaps = {
  parity: {
    "Grid 5": "unstyled on a Grid drops the look of its columns too",
  },
} as const satisfies Gaps;

type Parity = (typeof gridGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
