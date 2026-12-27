import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { type ProgressPart, progressParts } from "#/src/progress-context.ts";
import { ProgressLabel } from "#/src/ProgressLabel.tsx";
import {
  type ProgressFillProps,
  type ProgressRootOwnProps,
  shareOf,
} from "#/src/progress-props.ts";
import { ProgressRoot } from "#/src/ProgressRoot.tsx";
import { ProgressSection } from "#/src/ProgressSection.tsx";
import { stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
});

export type ProgressProps = ElementProps<
  "div",
  typeof styles,
  ProgressRootOwnProps &
    Omit<ProgressFillProps, "value"> & {
      /** The share of the track the section fills, from 0 to 100, and 0 unless given. Not read while `indeterminate`. */
      value?: number;
      children?: never;
      /** Names the filled section, which is the `progressbar`. Every other attribute but `aria-valuetext` goes to the track: to name the section by `aria-labelledby`, write a `Progress.Section` in a `Progress.Root`. */
      "aria-label"?: string;
      /** What a screen reader reads as the value of the filled section, in place of its percentage, or of nothing while `indeterminate`. */
      "aria-valuetext"?: string;
    },
  ProgressPart
>;

const defaults = defaultsOf<ProgressProps>("Progress")({});

export function Progress(rawProps: ProgressProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("Progress", styles, props, {
    keep: [
      "children",
      "value",
      "indeterminate",
      "color",
      "shine",
      "animated",
      "aria-label",
      "aria-valuetext",
      "size",
    ],
    wraps: progressParts,
  });
  return (
    <ProgressRoot {...root} size={props.size}>
      <ProgressSection
        value={shareOf(props.value)}
        indeterminate={props.indeterminate}
        color={props.color}
        shine={props.shine}
        animated={props.animated}
        aria-label={props["aria-label"]}
        aria-valuetext={props["aria-valuetext"]}
      />
    </ProgressRoot>
  );
}

Progress.Root = ProgressRoot;
Progress.Section = ProgressSection;
Progress.Label = ProgressLabel;
Progress.classes = stableClassesLike("Progress", ProgressRoot.classes);
Progress.extend = extend<ProgressProps>;
Progress.withProps = withProps(Progress);
