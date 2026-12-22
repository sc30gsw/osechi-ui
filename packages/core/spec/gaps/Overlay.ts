import type { Gaps } from "#/spec/gaps.ts";

export const overlayGaps = {
  parity: {
    "Overlay 1": "backgroundOpacity replaces the alpha that color carries, instead of fading it",
  },
} as const satisfies Gaps;

type Parity = (typeof overlayGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
