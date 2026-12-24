import type { Gaps } from "#/spec/gaps.ts";

export const nativeSelectGaps = {
  behaviour: {
    "NativeSelect 1": {
      says: "in every order of writes, choices, changes of the options and form resets, a NativeSelect shows the option of the value its app holds, but right after a form reset, and one that has left the page reads and writes nothing",
      specifiedBy: "verify-formal-native-select",
    },
  },
} as const satisfies Gaps;

type Behaviour = (typeof nativeSelectGaps)["behaviour"];

declare module "#/spec/gaps.ts" {
  interface BehaviourGapItems extends Behaviour {}
}
