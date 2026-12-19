import type { Gaps } from "#/spec/gaps.ts";

export const osechiProviderGaps = {
  parity: {
    "step 14": "the rest of OsechiProvider",
  },
} as const satisfies Gaps;

type Parity = (typeof osechiProviderGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
