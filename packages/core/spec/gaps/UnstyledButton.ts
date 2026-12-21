import type { Gaps } from "#/spec/gaps.ts";

export const unstyledButtonGaps = {
  parity: {
    "UnstyledButton 1":
      'the element renderRoot returns is given type="button" when component is button',
  },
} as const satisfies Gaps;

type Parity = (typeof unstyledButtonGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
