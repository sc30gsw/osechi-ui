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
import { containerVariables } from "#/src/Container.variables.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    display: {
      default: null,
      '[data-strategy="grid"]': "grid",
    },
    gridTemplateColumns: {
      default: null,
      '[data-strategy="grid"]': "1fr min(100%, var(--container-size)) 1fr",
    },
    marginInline: "auto",
    maxWidth: {
      default: "var(--container-size)",
      "[data-fluid]": "100%",
      '[data-strategy="grid"]': "none",
    },
    paddingInline: {
      default: tokens["--osechi-spacing-md"],
      '[data-strategy="grid"]': 0,
    },
  },
});

export type ContainerProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The widest the Container gets, its side padding included, or with `strategy` `grid` the widest its middle column gets: a key of the `container-size` scale, a number of pixels or any CSS length. */
    size?: VariableProp<typeof containerVariables, "container-size">;
    /** With `strategy` `block`, takes the whole width of its parent, whatever `size` says; with `grid`, the middle column keeps the `md` width. */
    fluid?: boolean;
    /** `block` centres the Container at up to `size` wide, with its side padding inside that width; `grid` puts each child in the middle column of a grid with no side padding, a child with `data-breakout` spans the full width, and a direct child with `data-container` inside that one keeps the middle column's width. */
    strategy?: "block" | "grid";
  }
>;

const fluidGridSize = "md";
const defaults = defaultsOf<ContainerProps>(containerVariables)({ size: "md", strategy: "block" });

const rootVariables = rootVariablesOf(containerVariables, defaults, {
  variables: {
    "container-size": (given) => (given.fluid ? fluidGridSize : given.size),
  },
});

export function Container(rawProps: ContainerProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(containerVariables, styles, props, {
    ...rootVariables,
    keep: ["fluid", "size", "strategy"],
    mod: () => [
      { fluid: props.fluid ? "true" : undefined, strategy: props.strategy },
      sizeMod(rawProps.size),
    ],
  });
  return <div {...root} />;
}

Container.varsResolver = varsResolverOf(containerVariables, defaults, rootVariables);
Container.extend = extend<ContainerProps>;
Container.withProps = withProps(Container);
