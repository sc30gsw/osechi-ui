import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stackVariables } from "#/src/Stack.variables.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--stack-align": "stretch",
    "--stack-gap": tokens["--osechi-spacing-md"],
    "--stack-justify": "flex-start",
    alignItems: "var(--stack-align, stretch)",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: `var(--stack-gap, ${tokens["--osechi-spacing-md"]})`,
    justifyContent: "var(--stack-justify, flex-start)",
  },
});

export type StackProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The space between children: a key of the `spacing` scale, a number of pixels or any CSS length. */
    gap?: VariableProp<typeof stackVariables, "stack-gap">;
    align?: VariableProp<typeof stackVariables, "stack-align", JSX.CSSProperties["align-items"]>;
    justify?: VariableProp<
      typeof stackVariables,
      "stack-justify",
      JSX.CSSProperties["justify-content"]
    >;
  }
>;

const defaults = defaultsOf<StackProps>(stackVariables)({});

const rootVariables = rootVariablesOf(stackVariables, defaults, {
  variables: { "stack-align": "align", "stack-gap": "gap", "stack-justify": "justify" },
});

export function Stack(rawProps: StackProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(stackVariables, styles, props, {
    ...rootVariables,
  });
  return <div {...root} />;
}

Stack.varsResolver = varsResolverOf(stackVariables, defaults, rootVariables);
Stack.extend = extend<StackProps>;
Stack.withProps = withProps(Stack);
