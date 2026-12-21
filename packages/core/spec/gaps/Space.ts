import type { Gaps } from "#/spec/gaps.ts";

export const spaceGaps = {
  parity: {
    "Space 1":
      "unstyled keeps the minimum width and height w and h give, as the reference's style props do",
  },
} as const satisfies Gaps;

type Parity = (typeof spaceGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
