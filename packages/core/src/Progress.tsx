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
import type { ProgressFillProps, ProgressRootOwnProps } from "#/src/progress-props.ts";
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
    ProgressFillProps & {
      children?: never;
      /** Names the filled section, which is the `progressbar`. Every other attribute goes to the track: to name the section by `aria-labelledby` or give it an `aria-valuetext`, write a `Progress.Section` in a `Progress.Root`. */
      "aria-label"?: string;
    },
  ProgressPart
>;

const defaults = defaultsOf<ProgressProps>("Progress")({});

export function Progress(rawProps: ProgressProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("Progress", styles, props, {
    keep: ["children", "value", "color", "striped", "animated", "aria-label", "size"],
    wraps: progressParts,
  });
  return (
    <ProgressRoot {...root} size={props.size}>
      <ProgressSection
        value={props.value}
        color={props.color}
        striped={props.striped}
        animated={props.animated}
        aria-label={props["aria-label"]}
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
