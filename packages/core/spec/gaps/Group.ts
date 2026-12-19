import type { Gaps } from "#/spec/gaps.ts";

export const groupGaps = {
  parity: {
    "Group 1":
      "--group-align, --group-justify and --group-wrap on the root, under the reference's names",
  },
} as const satisfies Gaps;

type Parity = (typeof groupGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
