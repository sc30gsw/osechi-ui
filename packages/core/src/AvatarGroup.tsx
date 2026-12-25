import * as stylex from "@stylexjs/stylex";
import { AvatarGroupContext } from "#/src/avatar-group-context.ts";
import { avatarGroupVariables } from "#/src/AvatarGroup.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--ag-spacing": tokens["--osechi-spacing-xs"],
    alignItems: "center",
    boxSizing: "border-box",
    display: "flex",
    paddingInlineStart: "var(--ag-spacing)",
  },
});

export type AvatarGroupProps = ElementProps<
  "div",
  typeof styles,
  {
    /** How far each Avatar lies over the one before it: a key of the `spacing` scale, `xs` when unset, a number of pixels or any CSS length. */
    spacing?: VariableProp<typeof avatarGroupVariables, "ag-spacing">;
  }
>;

const defaults = defaultsOf<AvatarGroupProps>(avatarGroupVariables)({});

export function AvatarGroup(rawProps: AvatarGroupProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(avatarGroupVariables, styles, props, {
    keep: ["children"],
    variables: { "ag-spacing": "spacing" },
  });
  return (
    <div {...root}>
      <AvatarGroupContext value={true}>{props.children}</AvatarGroupContext>
    </div>
  );
}

AvatarGroup.classes = { root: stableClass("AvatarGroup", "root") };
AvatarGroup.extend = extend<AvatarGroupProps>;
AvatarGroup.withProps = withProps(AvatarGroup);
