import type { Gaps } from "#/spec/gaps.ts";

export const flexGaps = {
  parity: {
    "Flex 1":
      "with unstyled, gap, rowGap, columnGap, align, justify, wrap and direction still set their properties on the root",
  },
} as const satisfies Gaps;

type Parity = (typeof flexGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
