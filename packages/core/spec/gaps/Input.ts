import type { Gaps } from "#/spec/gaps.ts";

export const inputGaps = {
  behaviour: {
    "Input 1": {
      says: "in every order of edits, compositions and writes, a text field shows the text its app holds, but while the user composes text or an unfinished number, or while the app has still to hear of it, and one that has left the page is not written",
      specifiedBy: "verify-formal-held-text",
    },
  },
} as const satisfies Gaps;

type Behaviour = (typeof inputGaps)["behaviour"];

declare module "#/spec/gaps.ts" {
  interface BehaviourGapItems extends Behaviour {}
}
