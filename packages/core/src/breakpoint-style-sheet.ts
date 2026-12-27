import { schemeHidingRules } from "#/src/color-schemes.ts";
import { responsiveCoreVariables } from "#/src/core-variables.ts";
import {
  breakpointLayer,
  colorSchemeLayer,
  hiddenLayer,
  libraryCascadeLayer,
  libraryLayerOrder,
  outerLayerOrder,
} from "#/src/layers.ts";
import { hiddenPartRule } from "#/src/stable-class.ts";
import { breakpointRules, type BreakpointSet } from "#/src/style-prop-table.ts";

export function breakpointStyleSheet(set: BreakpointSet): string {
  const layers = [
    [breakpointLayer, breakpointRules(responsiveCoreVariables, set)],
    [colorSchemeLayer, schemeHidingRules.join("")],
    [hiddenLayer, hiddenPartRule],
  ]
    .map(([layer, rules]) => `@layer ${layer}{${rules}}`)
    .join("");
  return `${outerLayerOrder}@layer ${libraryCascadeLayer}{${libraryLayerOrder}${layers}}`;
}
