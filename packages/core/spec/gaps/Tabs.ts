import type { Gaps } from "#/spec/gaps.ts";

export const tabsGaps = {
  parity: {
    "Tabs 22": "with unstyled, the list, the tabs and the panels keep their look",
  },
} as const satisfies Gaps;

type Parity = (typeof tabsGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
