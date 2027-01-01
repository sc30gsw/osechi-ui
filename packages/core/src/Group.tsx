import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children } from "solid-js";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { balancedRowsLook, type FlexWrap, writtenWrap } from "#/src/flex-wrap.ts";
import { groupVariables } from "#/src/Group.variables.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const drawnGap = `var(--group-gap, ${tokens["--osechi-spacing-md"]})`;

const own = stylex.create({
  root: {
    "--group-align": "center",
    "--group-gap": tokens["--osechi-spacing-md"],
    "--group-justify": "flex-start",
    "--group-wrap": "wrap",
    alignItems: "var(--group-align, center)",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "row",
    flexWrap: "var(--group-wrap, wrap)",
    gap: drawnGap,
    justifyContent: "var(--group-justify, flex-start)",
  },
});

type GroupContext = {
  /** The width that `grow` with `preventGrowOverflow` keeps each child to, given even when they are off. */
  readonly childWidth: string;
};

const styles = withSharedLook(balancedRowsLook, own);

export type GroupProps = ElementProps<
  "div",
  typeof styles,
  {
    justify?: VariableProp<
      typeof groupVariables,
      "group-justify",
      JSX.CSSProperties["justify-content"]
    >;
    align?: VariableProp<typeof groupVariables, "group-align", JSX.CSSProperties["align-items"]>;
    /** The `flex-wrap` of the root. `balance` wraps, and evens out how full the rows are where the browser can; elsewhere it wraps as `wrap` does. */
    wrap?: VariableProp<typeof groupVariables, "group-wrap", FlexWrap>;
    /** The space between children and between wrapped rows: a key of the `spacing` scale, a number of pixels or any CSS length. */
    gap?: VariableProp<typeof groupVariables, "group-gap">;
    grow?: boolean;
    /** With `grow`, keeps each child to its share, so a long child does not push the others out. */
    preventGrowOverflow?: boolean;
  },
  never,
  GroupContext
>;

const defaults = defaultsOf<GroupProps>(groupVariables)({ preventGrowOverflow: true });

const rootVariables = rootVariablesOf(groupVariables, defaults, {
  variables: {
    "group-align": "align",
    "group-child-width": (given, _theme, { childWidth }) => {
      if (!given.grow) return undefined;
      return given.preventGrowOverflow ? childWidth : "none";
    },
    "group-gap": "gap",
    "group-justify": "justify",
    "group-wrap": (given) => writtenWrap(given.wrap),
  },
});

export function Group(rawProps: GroupProps) {
  const props = withDefaults(defaults, rawProps);
  const resolved = children(() => props.children);
  const present = () => resolved.toArray().filter(rendersSomething);
  const childWidth = () => `calc((100% + ${drawnGap}) / ${present().length} - ${drawnGap})`;
  const { root } = createParts(groupVariables, styles, props, {
    context: () => ({
      get childWidth() {
        return childWidth();
      },
    }),
    ...rootVariables,
    keep: ["children", "grow", "preventGrowOverflow", "wrap"],
    mod: () => ({ grow: props.grow ? "true" : undefined }),
  });
  return <div {...root}>{present()}</div>;
}

Group.varsResolver = varsResolverOf(groupVariables, defaults, rootVariables);
Group.extend = extend<GroupProps>;
Group.withProps = withProps(Group);
