import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { compiledClass } from "#/src/part-sources.ts";

const styles = stylex.create({
  row: {
    alignItems: "center",
    display: "flex",
    gap: "0.125rem",
  },
});

type ClearSectionProps = {
  readonly clearButton: JSX.Element;
  readonly children: JSX.Element;
};

export const widthOfBoth = "calc(var(--input-height) * 2)";

export function ClearSection(props: ClearSectionProps) {
  return (
    <div class={compiledClass(styles.row)}>
      {props.clearButton}
      {props.children}
    </div>
  );
}
