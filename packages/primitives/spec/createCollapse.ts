import { collapseSpecEntries } from "#/spec/collapse-checks.ts";
import type { PrimitiveSpec } from "#/spec/format.ts";

export const createCollapseSpec: PrimitiveSpec = {
  entries: collapseSpecEntries("createCollapse", "height", (library) => library.createCollapse),
};
