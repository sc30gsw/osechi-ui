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
import { PillGroupContext, type PillStylesContext } from "#/src/pill-context.ts";
import { usePillsInput } from "#/src/pills-input-context.ts";
import { pillLength, type PillSize } from "#/src/pill-sizes.ts";
import { pillGroupVariables } from "#/src/PillGroup.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const onOneLine = "[data-no-wrap]";

const styles = stylex.create({
  root: {
    "--pg-gap": "0.5rem",
    "--pg-edge-line": { default: "-0.25rem", [onOneLine]: "0px" },
    "--pg-pill-min-width": { default: "auto", [onOneLine]: "3rem" },
    alignItems: "center",
    boxSizing: "border-box",
    display: "flex",
    flexWrap: { default: "wrap", [onOneLine]: "nowrap" },
    gap: "var(--pg-gap)",
    marginBlock: { default: null, [onOneLine]: "-0.25rem" },
    overflow: { default: null, [onOneLine]: "hidden" },
    paddingBlock: { default: null, [onOneLine]: "0.25rem" },
  },
});

export type PillGroupProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The space between pills: `xs` to `xl` for the space that goes with that size, a number of pixels or any CSS length. The space of `size` unless given. */
    gap?: VariableProp<typeof pillGroupVariables, "pg-gap", PillSize>;
    /** The size of the pills that give none, and of the space between them. `sm` unless given. A named size of the `PillsInput` around it wins over this. */
    size?: PillSize;
    /** Disables every `Pill` in the group. */
    disabled?: boolean;
    /** Lets the pills go on to the next line, `true` unless given. `false` keeps them on one line: each is at least 3rem wide and shrinks no further, with an ellipsis in a text that is cut, and the group hides what still does not fit. */
    wrap?: boolean;
  },
  never,
  PillStylesContext
>;

const defaults = defaultsOf<PillGroupProps>(pillGroupVariables)({});

const rootVariables = rootVariablesOf(pillGroupVariables, defaults, {
  variables: { "pg-gap": ({ gap }, _theme, { size }) => pillLength(gap ?? size, "gap") },
});

export function PillGroup(rawProps: PillGroupProps) {
  const props = withDefaults(defaults, rawProps);
  const pillsInput = usePillsInput();
  const size = () => pillsInput?.size() ?? props.size;
  const { root } = createParts(pillGroupVariables, styles, props, {
    context: () => ({ size: size() ?? undefined, withinInput: pillsInput !== null }),
    keep: ["children", "disabled", "gap", "size", "wrap"],
    ...rootVariables,
    mod: () => [sizeMod(size()), { noWrap: props.wrap === false }],
  });
  return (
    <div {...root}>
      <PillGroupContext
        value={{ size, disabled: () => props.disabled === true, wraps: () => props.wrap !== false }}
      >
        {props.children}
      </PillGroupContext>
    </div>
  );
}

PillGroup.classes = { root: stableClass("PillGroup", "root") };
PillGroup.varsResolver = varsResolverOf(pillGroupVariables, defaults, rootVariables);
PillGroup.extend = extend<PillGroupProps>;
PillGroup.withProps = withProps(PillGroup);
