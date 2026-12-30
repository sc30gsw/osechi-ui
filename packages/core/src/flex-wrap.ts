import type { JSX } from "@solidjs/web";
import { eachValue, type StyleProp } from "#/src/style-props.ts";

export type FlexWrap = NonNullable<JSX.CSSProperties["flex-wrap"]> | "balance";

export function writtenWrap(wrap: StyleProp<FlexWrap>) {
  return eachValue<FlexWrap>(wrap, (each) =>
    each === "balance" ? "var(--flex-balance, wrap)" : each,
  );
}
