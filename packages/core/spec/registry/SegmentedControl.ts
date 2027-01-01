import { segmentedControlLook } from "#/spec/look/SegmentedControl.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { segmentedControlSpec } from "#/spec/SegmentedControl.ts";

export const segmentedControlRows = {
  SegmentedControl: {
    function: { written: segmentedControlSpec },
    look: { written: segmentedControlLook },
  },
} as const satisfies RegistryRows;

type Own = typeof segmentedControlRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
