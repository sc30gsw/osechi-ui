import type { Gaps } from "#/spec/gaps.ts";

export const unstyledButtonGaps = {
  parity: {
    "UnstyledButton 1":
      'renderRoot is given type="button" when component is button, whatever element it returns. UnstyledButton.render-root.type wins: the type replaces one written before the spread, so the renderRoot half of "UnstyledButton does not clobber type on renderRoot or a custom component" in tests/unstyled-button.test.tsx and the anchor with no type in UnstyledButton.render-root.carries change with it',
  },
} as const satisfies Gaps;

type Parity = (typeof unstyledButtonGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
