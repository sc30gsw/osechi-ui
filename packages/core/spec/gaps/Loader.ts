import type { Gaps } from "#/spec/gaps.ts";

export const loaderGaps = {
  parity: {
    "Loader 1": "each bar and each dot of a Loader moves by itself, in turn",
    "Loader 2":
      "an unstyled built-in loader reads a percentage given through a custom property as a share of its container's width",
  },
} as const satisfies Gaps;

type Parity = (typeof loaderGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
