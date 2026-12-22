import { collapseSpecEntries } from "#/spec/collapse-checks.ts";
import type { PrimitiveSpec } from "#/spec/format.ts";

export const createHorizontalCollapseSpec: PrimitiveSpec = {
  entries: collapseSpecEntries(
    "createHorizontalCollapse",
    "width",
    (library) => library.createHorizontalCollapse,
  ),
};
