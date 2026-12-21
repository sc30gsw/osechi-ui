import type { Gaps } from "#/spec/gaps.ts";

export const boxGaps = {
  parity: {
    "Box 7":
      "ff given text, mono, monospace, heading or headings takes the theme's font family of that name",
    "Box 8": "bd resolves its colour through the theme's palettes and its unitless width to rem",
  },
} as const satisfies Gaps;

type Parity = (typeof boxGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
