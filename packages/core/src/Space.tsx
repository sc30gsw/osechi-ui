import * as stylex from "@stylexjs/stylex";
import { merge } from "solid-js";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";

const styles = stylex.create({
  root: {},
});

export type SpaceProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<SpaceProps>("Space")({});

export function Space(rawProps: SpaceProps) {
  const props = withDefaults(defaults, rawProps);
  const sized = merge(props, {
    get miw() {
      return props.miw ?? props.w;
    },
    get mih() {
      return props.mih ?? props.h;
    },
  });
  const { root } = createParts("Space", styles, sized);
  return <div {...root} />;
}

Space.extend = extend<SpaceProps>;
Space.withProps = withProps(Space);
