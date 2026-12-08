import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createParts, type ElementProps } from "#/src/parts.ts";
import { stackVariables } from "#/src/Stack.variables.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    alignItems: "stretch",
    display: "flex",
    flexDirection: "column",
    gap: tokens["--osechi-spacing-md"],
    justifyContent: "flex-start",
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

export function Stack(props: StackProps) {
  const { root } = createParts(stackVariables, styles, props, {
    variables: { "stack-align": "align", "stack-gap": "gap", "stack-justify": "justify" },
  });
  return <div {...root} />;
}
