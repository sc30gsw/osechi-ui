import type { Gaps } from "#/spec/gaps.ts";

export const foundationsGaps = {
  parity: {
    "foundations 19": "the static Component.classes, each part's stable class",
    "foundations 20": "the static Component.varsResolver",
  },
} as const satisfies Gaps;

type Parity = (typeof foundationsGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
