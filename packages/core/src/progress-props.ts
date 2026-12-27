import type { OsechiColor } from "#/src/colors.ts";
import type { ProgressOrientation } from "#/src/progress-context.ts";
import type { progressRootVariables } from "#/src/ProgressRoot.variables.ts";
import type { VariableProp } from "#/src/style-props.ts";

export type ProgressRootOwnProps = {
  /** The height of the track, or its width when `orientation` is `vertical`: a key of the `progress-size` scale (`md` unless given), a number of pixels or any CSS length. */
  size?: VariableProp<typeof progressRootVariables, "progress-size">;
  /** The corners of the track and of its filled ends: a key of the `radius` scale, a number of pixels or any CSS length; unless given, the theme's default radius, or with none half of `size`. */
  radius?: VariableProp<typeof progressRootVariables, "progress-radius">;
  /** The theme's `autoContrast` unless given. On, the text of each label is the palette's own text, or black or white for a shade or any other colour; `false` makes it the theme's white. */
  autoContrast?: boolean;
  /** Milliseconds a section takes to reach a new value, 300 unless given. Under `prefers-reduced-motion: reduce` it changes at once. */
  transitionDuration?: number;
  /** `vertical` fills the track from the bottom; the track is then as tall as you make it. */
  orientation?: ProgressOrientation;
};

export type ProgressFillProps = {
  /** The share of the track the section fills, from 0 to 100. Not read while `indeterminate`. */
  value: number;
  /** For work whose end is not known: a short section passes along the track, over and over, and a screen reader hears no value. Under `prefers-reduced-motion: reduce` it rests at the start of the track. */
  indeterminate?: boolean;
  /** A palette, at the theme's `primaryShade`, a palette's shade or any CSS colour. The primary palette unless given. */
  color?: OsechiColor;
  /** Lights the leading end of the section, less where it holds text. */
  shine?: boolean;
  /** Passes one light along the section, over and over. Under `prefers-reduced-motion: reduce` it rests at the leading end, as with `shine`. */
  animated?: boolean;
};

export const shareOf = (value: number | undefined) => (value === undefined ? 0 : value);
