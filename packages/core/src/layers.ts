export const colorLayer = "colors";
export const libraryCascadeLayer = "osechi";
export const typographyLayer = "typography";
export const componentLayer = "components";
export const extensionLayer = "extensions";
export const extensionVariableLayer = "variables";
export const stylePropLayer = "style-props";
export const breakpointLayer = "breakpoints";
export const colorSchemeLayer = "color-scheme";
export const childRuleLayer = "child-rules";
export const hiddenLayer = "hidden";
export const behaviourSdkLayer = "ui-sdk";

const outerLayers = [behaviourSdkLayer, libraryCascadeLayer] as const;
export const libraryLayers = [
  colorLayer,
  typographyLayer,
  componentLayer,
  extensionLayer,
  stylePropLayer,
  breakpointLayer,
  colorSchemeLayer,
  hiddenLayer,
] as const;
export const outerLayerOrder = `@layer ${outerLayers.join(", ")};`;
export const libraryLayerOrder = `@layer ${libraryLayers.join(", ")};`;

export function inLibraryLayers(
  layers: readonly (readonly [layer: (typeof libraryLayers)[number], rules: string])[],
): string {
  const written = layers.map(([layer, rules]) => `@layer ${layer}{${rules}}`).join("");
  return `${outerLayerOrder}@layer ${libraryCascadeLayer}{${libraryLayerOrder}${written}}`;
}
