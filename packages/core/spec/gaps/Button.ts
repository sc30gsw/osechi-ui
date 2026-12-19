import type { Gaps } from "#/spec/gaps.ts";

export const buttonGaps = {
  parity: {
    "Button 3":
      "the white and gradient variants and the colour variables under the reference's names",
    "Button 22": "the look of each variant in each state and scheme",
  },
  behaviour: {
    "Button 24": {
      says: "a disabled Button does not call onClick",
      specifiedBy: "verify-formal-button-states",
    },
    "Button 25": {
      says: "a Button given data-disabled keeps taking focus",
      specifiedBy: "verify-formal-button-states",
    },
    "Button 26": {
      says: "a loading Button keeps focus and does not call onClick",
      specifiedBy: "verify-formal-button-states",
    },
    "Button 27": {
      says: "a consumer's onFocus and onBlur are called once per focus and blur",
      specifiedBy: "verify-formal-button-states",
    },
  },
} as const satisfies Gaps;

type Parity = (typeof buttonGaps)["parity"];
type Behaviour = (typeof buttonGaps)["behaviour"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
  interface BehaviourGapItems extends Behaviour {}
}
