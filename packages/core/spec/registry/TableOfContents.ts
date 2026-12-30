import { tableOfContentsLook } from "#/spec/look/TableOfContents.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { tableOfContentsSpec } from "#/spec/TableOfContents.ts";

export const tableOfContentsRows = {
  TableOfContents: {
    function: { written: tableOfContentsSpec },
    look: { written: tableOfContentsLook },
  },
} as const satisfies RegistryRows;

type Own = typeof tableOfContentsRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
