import type { Gaps } from "#/spec/gaps.ts";

export const portalGaps = {
  parity: {
    "Portal 1": "Portal and OptionalPortal have extend and withProps",
  },
} as const satisfies Gaps;

type Parity = (typeof portalGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
