import { expandingStatusSpec } from "#/spec/ExpandingStatus.ts";
import { expandingStatusLook } from "#/spec/look/ExpandingStatus.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const expandingStatusRows = {
  ExpandingStatus: {
    function: { written: expandingStatusSpec },
    look: { written: expandingStatusLook },
  },
  ExpandingStatusTarget: { coveredBy: "ExpandingStatus" },
  ExpandingStatusDetails: { coveredBy: "ExpandingStatus" },
} as const satisfies RegistryRows;

type Own = typeof expandingStatusRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
