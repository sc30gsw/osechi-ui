import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { eachValue, type StyleProp } from "#/src/style-props.ts";

export type FlexWrap = NonNullable<JSX.CSSProperties["flex-wrap"]> | "balance";

export const balancedRowsLook = stylex.create({
  root: {
    "--flex-balance": {
      default: null,
      "@supports (flex-wrap: balance)": "balance",
    },
  },
});

export function writtenWrap(wrap: StyleProp<FlexWrap>) {
  return eachValue<FlexWrap>(wrap, (each) =>
    each === "balance" ? "var(--flex-balance, wrap)" : each,
  );
}
