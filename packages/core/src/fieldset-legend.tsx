import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { compiledClass } from "#/src/part-sources.ts";

const gapInTheLine = "0.25rem";

const noLimitThatWebKitMeasures = "1000%";

const styles = stylex.create({
  inside: { display: "contents" },
  border: {
    marginInlineStart: `calc(-1 * ${gapInTheLine})`,
    maxInlineSize: noLimitThatWebKitMeasures,
    paddingInline: gapInTheLine,
  },
});

type FieldsetLegendProps = {
  readonly placement: keyof typeof styles;
  readonly unstyled: boolean | undefined;
  readonly children: JSX.Element;
};

export function FieldsetLegend(props: FieldsetLegendProps): JSX.Element {
  return (
    <legend class={props.unstyled ? undefined : compiledClass(styles[props.placement])}>
      {props.children}
    </legend>
  );
}
