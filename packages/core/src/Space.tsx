import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { spaceVariables } from "#/src/Space.variables.ts";

const styles = stylex.create({
  root: {},
});

export type SpaceProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<SpaceProps>(spaceVariables)({});

export function Space(rawProps: SpaceProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(spaceVariables, styles, props, {
    variables: {
      "space-min-height": (given) => given.mih ?? given.h,
      "space-min-width": (given) => given.miw ?? given.w,
    },
  });
  return <div {...root} />;
}

Space.extend = extend<SpaceProps>;
Space.withProps = withProps(Space);
