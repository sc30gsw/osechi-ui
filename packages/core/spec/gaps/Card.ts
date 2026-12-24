import type { Gaps } from "#/spec/gaps.ts";

export const cardGaps = {
  parity: {
    "Card 1":
      "the focus ring of a section that takes focus shows over the section's content where that content is positioned",
  },
} as const satisfies Gaps;

type Parity = (typeof cardGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
