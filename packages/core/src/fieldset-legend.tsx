import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { compiledClass } from "#/src/part-sources.ts";

const styles = stylex.create({
  boxless: { display: "contents" },
});

type FieldsetLegendProps = {
  readonly unstyled: boolean | undefined;
  readonly children: JSX.Element;
};

export function FieldsetLegend(props: FieldsetLegendProps): JSX.Element {
  return (
    <legend class={props.unstyled ? undefined : compiledClass(styles.boxless)}>
      {props.children}
    </legend>
  );
}
