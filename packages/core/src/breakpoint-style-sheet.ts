import { responsiveCoreVariables } from "#/src/core-variables.ts";
import {
  breakpointLayer,
  libraryCascadeLayer,
  libraryLayerOrder,
  outerLayerOrder,
} from "#/src/layers.ts";
import { breakpointRules, type BreakpointSet } from "#/src/style-prop-table.ts";

export function breakpointStyleSheet(set: BreakpointSet): string {
  const rules = breakpointRules(responsiveCoreVariables, set);
  return `${outerLayerOrder}@layer ${libraryCascadeLayer}{${libraryLayerOrder}@layer ${breakpointLayer}{${rules}}}`;
}
