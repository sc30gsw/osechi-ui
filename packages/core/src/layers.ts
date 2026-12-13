export const colorLayer = "colors";
export const libraryCascadeLayer = "osechi";
export const componentLayer = "components";
export const stylePropLayer = "style-props";
export const colorSchemeLayer = "color-scheme";
export const containerQueryLayer = "container-queries";
export const childRuleLayer = "child-rules";
export const hiddenLayer = "hidden";
export const behaviourSdkLayer = "ui-sdk";

export const hostComponentLayer = "components";
export const hostLayerNames = ["theme", "base", hostComponentLayer, "utilities"] as const;
const outerLayers = [behaviourSdkLayer, libraryCascadeLayer] as const;
export const libraryLayers = [
  colorLayer,
  componentLayer,
  stylePropLayer,
  colorSchemeLayer,
  containerQueryLayer,
  hiddenLayer,
] as const;
export const hostLayerOrder = `@layer ${hostLayerNames.join(", ")};`;
export const outerLayerOrder = `@layer ${outerLayers.join(", ")};`;
export const libraryLayerPath = `${hostComponentLayer}.${libraryCascadeLayer}`;
export const libraryLayerOrder = `@layer ${libraryLayers.join(", ")};`;
export const layerOrder = `${hostLayerOrder}@layer ${hostComponentLayer}{${outerLayerOrder}@layer ${libraryCascadeLayer}{${libraryLayerOrder}}}`;
