import * as stylex from "@stylexjs/stylex";
import { createParts, type ElementProps } from "#/src/parts.ts";
import { spaceVariables } from "#/src/Space.variables.ts";

const styles = stylex.create({
  root: {},
});

export type SpaceProps = ElementProps<"div", typeof styles>;

export function Space(props: SpaceProps) {
  const { root } = createParts(spaceVariables, styles, props, {
    variables: {
      "space-min-height": (given) => given.h,
      "space-min-width": (given) => given.w,
    },
  });
  return <div {...root} />;
}
