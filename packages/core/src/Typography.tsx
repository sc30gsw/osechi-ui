import * as stylex from "@stylexjs/stylex";
import { createParts, type ElementProps, extend, withProps } from "#/src/parts.ts";
import type { CompiledPart } from "#/src/part-sources.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { typographyClass } from "#/src/typography-class.ts";

const look = stylex.create({
  root: {
    color: tokens["--osechi-color-text"],
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-md"],
    lineHeight: 1.75,
  },
});

const styles: { readonly root: CompiledPart } = {
  root: { ...look.root, typography: typographyClass },
};

export type TypographyProps = ElementProps<"div", typeof styles>;

export function Typography(props: TypographyProps) {
  const { root } = createParts("Typography", styles, props);
  return <div {...root} />;
}

Typography.classes = { root: stableClass("Typography", "root") };
Typography.extend = extend<TypographyProps>;
Typography.withProps = withProps(Typography);
