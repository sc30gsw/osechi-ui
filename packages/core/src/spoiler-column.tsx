import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { compiledClass } from "#/src/part-sources.ts";

const styles = stylex.create({
  column: { display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0 },
});

type SpoilerColumnProps = {
  readonly unstyled: boolean | undefined;
  readonly children: JSX.Element;
};

export function SpoilerColumn(props: SpoilerColumnProps): JSX.Element {
  return (
    <div class={props.unstyled ? undefined : compiledClass(styles.column)}>{props.children}</div>
  );
}
