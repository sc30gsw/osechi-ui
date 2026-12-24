import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {
    borderStyle: "none",
    borderWidth: 0,
    clip: "rect(0 0 0 0)",
    height: 1,
    margin: -1,
    overflow: "hidden",
    padding: 0,
    position: "absolute",
    whiteSpace: "nowrap",
    width: 1,
  },
});

export type VisuallyHiddenProps = ElementProps<"span", typeof styles>;

const defaults = defaultsOf<VisuallyHiddenProps>("VisuallyHidden")({});

export function VisuallyHidden(rawProps: VisuallyHiddenProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("VisuallyHidden", styles, props);
  return <span {...root} />;
}

VisuallyHidden.classes = { root: stableClass("VisuallyHidden", "root") };
VisuallyHidden.extend = extend<VisuallyHiddenProps>;
VisuallyHidden.withProps = withProps(VisuallyHidden);
