/** What `generateColors` and its companions may change about the ten shades. */
export type GenerateColorsOptions = {
  /**
   * The shade that is the given colour, from `0` to `9`. `"auto"` picks it by how light the
   * colour is for its hue, so a yellow lands on a lighter shade than a blue.
   * @default "auto"
   */
  baseShade?: number | "auto";
  /**
   * How light shade `0` is, from `0` to `1`, and at most `0.995`. A given colour that is lighter,
   * or nearly as light, wins over it.
   * @default 0.97
   */
  lightest?: number;
  /**
   * How light shade `9` is, from `0` to `1`, and at least `0.02`. A given colour that is darker,
   * or nearly as dark, wins over it.
   * @default 0.4
   */
  darkest?: number;
  /**
   * How vivid shade `0` is beside the given colour: `0` is grey and `1` as vivid. The shades of a
   * grey are all as grey as it is, whatever this and `darkestChroma` say.
   * @default 0.1
   */
  lightestChroma?: number;
  /**
   * How vivid shade `9` is beside the given colour: `0` is grey and `1` as vivid.
   * @default 0.55
   */
  darkestChroma?: number;
  /**
   * How many degrees the hue turns from shade `0` to shade `9`. The given colour keeps its hue.
   * @default 0
   */
  hueShift?: number;
};

/** Ten colours from the lightest to the darkest, as a theme's `colors` takes them. */
export type GeneratedColors = readonly [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
];
