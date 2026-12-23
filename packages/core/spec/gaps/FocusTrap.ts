import type { Gaps } from "#/spec/gaps.ts";

export const focusTrapGaps = {
  parity: {
    "FocusTrap 1":
      "FocusTrap.InitialFocus, a visually hidden span with tabindex -1 and data-autofocus, built on VisuallyHidden",
  },
} as const satisfies Gaps;

type Parity = (typeof focusTrapGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}
