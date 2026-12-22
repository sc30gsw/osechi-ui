import type { Gaps } from "#/spec/gaps.ts";

export const loaderGaps = {
  parity: {
    "Loader 1": "each bar and each dot of a Loader moves by itself, in turn",
  },
} as const satisfies Gaps;

type Parity = (typeof loaderGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
