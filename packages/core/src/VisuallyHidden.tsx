import * as stylex from "@stylexjs/stylex";
import { isHeadlessLook } from "#/src/headless-look.ts";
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

const hiddenWithoutLook = {
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  "clip-path": "inset(50%)",
  "white-space": "nowrap",
} as const;

export type VisuallyHiddenProps = ElementProps<"span", typeof styles>;

const defaults = defaultsOf<VisuallyHiddenProps>("VisuallyHidden")({});

export function VisuallyHidden(rawProps: VisuallyHiddenProps) {
  const props = withDefaults(defaults, rawProps);
  const isHeadless = isHeadlessLook();
  const { root } = createParts("VisuallyHidden", styles, props, {
    keptStyle: () => (isHeadless ? hiddenWithoutLook : {}),
  });
  return <span {...root} />;
}

VisuallyHidden.classes = { root: stableClass("VisuallyHidden", "root") };
VisuallyHidden.extend = extend<VisuallyHiddenProps>;
VisuallyHidden.withProps = withProps(VisuallyHidden);
