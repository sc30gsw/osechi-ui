import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { blockquoteVariables } from "#/src/Blockquote.variables.ts";
import { getThemeColor, parseThemeColor } from "#/src/color-functions.ts";
import { primaryName } from "#/src/color-table.ts";
import type { OsechiColor } from "#/src/colors.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import type { TextWrap } from "#/src/text-wrap.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--bq-bd": primaryColors["6"],
    "--bq-icon-color": primaryColors["9"],
    "--bq-icon-size": "1.5rem",
    borderInlineStartColor: "var(--bq-bd)",
    borderInlineStartStyle: "solid",
    borderInlineStartWidth: 4,
    color: tokens["--osechi-color-text"],
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-lg"],
    lineHeight: tokens["--osechi-line-height-lg"],
    margin: 0,
    paddingBlock: 4,
    paddingInlineStart: tokens["--osechi-spacing-md"],
    textWrap: "var(--bq-text-wrap, wrap)",
  },
  icon: {
    alignItems: "center",
    color: "var(--bq-icon-color)",
    display: "flex",
    fontSize: "var(--bq-icon-size)",
    height: "1em",
    justifyContent: "center",
    lineHeight: 1,
    marginBottom: 8,
    width: "1em",
  },
  cite: {
    color: tokens["--osechi-color-muted"],
    display: "block",
    fontSize: tokens["--osechi-font-size-sm"],
    fontStyle: "normal",
    lineHeight: tokens["--osechi-line-height-sm"],
    marginTop: 8,
  },
});

export type BlockquoteProps = ElementProps<
  "blockquote",
  typeof styles,
  {
    /** A decoration above the quote, hidden from assistive technology. Its part renders only when this holds something to show. */
    icon?: JSX.Element;
    /** The width, height and font size of the box that holds `icon`: a number of pixels or any CSS length. An icon drawn in `em` follows it. */
    iconSize?: VariableProp<typeof blockquoteVariables, "bq-icon-size">;
    /** The colour of the line and the icon: a palette, a palette's shade or any CSS colour, the primary palette unless given. A palette without a shade gives the icon its shade 9, which reads as text on the page. */
    color?: OsechiColor;
    /** The source of the quote, in a `<cite>` under it, which renders only when this holds something to show. A theme's `defaultProps` and `withProps` take it only as text or `false`. Give the element's own `cite` address in `attributes.root`. */
    cite?: JSX.Element;
    /** The CSS `text-wrap` of the quote. */
    textWrap?: TextWrap;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<BlockquoteProps>(blockquoteVariables)({
  color: primaryName,
  iconSize: 24,
});

function iconColorOf(color: OsechiColor, theme: OsechiTheme): string {
  const named = parseThemeColor({ color, theme });
  const isBarePalette = named.isThemeColor && named.shade === undefined;
  return getThemeColor(isBarePalette ? `${named.color}.9` : color, theme);
}

export function Blockquote(rawProps: BlockquoteProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const icon = children(() => props.icon);
  const cite = children(() => props.cite);
  const { root, part } = createParts(blockquoteVariables, styles, props, {
    keep: ["children", "cite", "color", "icon"],
    variables: {
      "bq-bd": () => getThemeColor(props.color, theme()),
      "bq-icon-color": () => iconColorOf(props.color, theme()),
      "bq-icon-size": "iconSize",
      "bq-text-wrap": "textWrap",
    },
  });
  return (
    <blockquote {...root}>
      <Show when={rendersSomething(icon())}>
        <span {...part("icon")} aria-hidden="true">
          {icon()}
        </span>
      </Show>
      {props.children}
      <Show when={rendersSomething(cite())}>
        <cite {...part("cite")}>{cite()}</cite>
      </Show>
    </blockquote>
  );
}

Blockquote.classes = {
  root: stableClass("Blockquote", "root"),
  icon: stableClass("Blockquote", "icon"),
  cite: stableClass("Blockquote", "cite"),
};
Blockquote.extend = extend<BlockquoteProps>;
Blockquote.withProps = withProps(Blockquote);
