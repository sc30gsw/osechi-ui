import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { typographyMark } from "#/src/typography-class.ts";

const own = stylex.create({
  root: {
    color: tokens["--osechi-color-text"],
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-md"],
    lineHeight: 1.75,
  },
});

const styles = withSharedLook(typographyMark, own);

export type TypographyProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<TypographyProps>("Typography")({});

export function Typography(rawProps: TypographyProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("Typography", styles, props);
  return <div {...root} />;
}

Typography.classes = { root: stableClass("Typography", "root") };
Typography.extend = extend<TypographyProps>;
Typography.withProps = withProps(Typography);
