import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { PillGroupContext } from "#/src/pill-context.ts";
import { pillLength, type PillSize } from "#/src/pill-sizes.ts";
import { pillGroupVariables } from "#/src/PillGroup.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";

const styles = stylex.create({
  root: {
    "--pg-gap": "0.5rem",
    alignItems: "center",
    boxSizing: "border-box",
    display: "flex",
    flexWrap: "wrap",
    gap: "var(--pg-gap)",
  },
});

export type PillGroupProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The space between pills: the space a group of that size has, a number of pixels or any CSS length. The one of `size` unless given. */
    gap?: VariableProp<typeof pillGroupVariables, "pg-gap", PillSize>;
    /** The size of each `Pill` in the group that has none of its own, and of the space between them, `sm` unless given. */
    size?: PillSize;
    /** Disables every `Pill` in the group. */
    disabled?: boolean;
  }
>;

const defaults = defaultsOf<PillGroupProps>(pillGroupVariables)({});

export function PillGroup(rawProps: PillGroupProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(pillGroupVariables, styles, props, {
    keep: ["children", "disabled", "gap", "size"],
    variables: { "pg-gap": ({ gap, size }) => pillLength(gap ?? size, "gap") },
    mod: () => sizeMod(props.size),
  });
  return (
    <div {...root}>
      <PillGroupContext value={{ size: () => props.size, disabled: () => props.disabled === true }}>
        {props.children}
      </PillGroupContext>
    </div>
  );
}

PillGroup.classes = { root: stableClass("PillGroup", "root") };
PillGroup.extend = extend<PillGroupProps>;
PillGroup.withProps = withProps(PillGroup);
