import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { blockquoteVariables } from "#/src/Blockquote.variables.ts";
import { getContrastColor, getThemeColor, parseThemeColor } from "#/src/color-functions.ts";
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
import { hasShadesPerScheme } from "#/src/theme-palettes.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const iconPositions = ["start", "line", "top"] as const;
const defaultIconPosition = "start";

const styles = stylex.create({
  root: {
    "--bq-bd": { default: primaryColors["6"], '[data-icon-position="line"]': primaryColors["3"] },
    "--bq-icon-color": {
      default: primaryColors["9"],
      '[data-icon-position="line"]': primaryColors["6"],
    },
    "--bq-icon-contrast": primaryColors.contrast,
    "--bq-icon-size": "1.5rem",
    borderInlineStartColor: "var(--bq-bd)",
    borderInlineStartStyle: "solid",
    borderInlineStartWidth: { default: "0.25rem", '[data-icon-position="start"]': 0 },
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    fontSize: tokens["--osechi-font-size-lg"],
    lineHeight: tokens["--osechi-line-height-lg"],
    marginBlock: 0,
    marginInlineEnd: 0,
    marginInlineStart: {
      default: 0,
      '[data-icon-position="line"]': "calc(var(--bq-icon-size) * 2 / 3 - 0.125rem)",
    },
    minHeight: {
      default: null,
      '[data-icon-position="line"]': "calc(var(--bq-icon-size) * 4 / 3)",
      '[data-icon-position="start"]': "var(--bq-icon-size)",
    },
    paddingBlock: "0.25rem",
    paddingInlineStart: {
      default: tokens["--osechi-spacing-md"],
      '[data-icon-position="line"]': "calc(var(--bq-icon-size) * 2 / 3 + 0.25rem)",
      '[data-icon-position="start"]': "calc(var(--bq-icon-size) + 0.75rem)",
    },
    position: "relative",
    textWrap: "var(--bq-text-wrap, wrap)",
  },
  icon: {
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      '[data-icon-position="line"]': "var(--bq-icon-color)",
    },
    borderRadius: { default: null, '[data-icon-position="line"]': "50%" },
    boxSizing: "content-box",
    color: {
      default: "var(--bq-icon-color)",
      '[data-icon-position="line"]': "var(--bq-icon-contrast)",
    },
    display: "flex",
    fontSize: "var(--bq-icon-size)",
    height: "1em",
    insetBlockStart: {
      default: null,
      '[data-icon-position="line"]': "50%",
      '[data-icon-position="start"]': "max(1.125rem, 0.5em)",
    },
    insetInlineStart: {
      default: null,
      '[data-icon-position="line"]': "calc(-2em / 3 - 0.125rem)",
      '[data-icon-position="start"]': 0,
    },
    justifyContent: "center",
    lineHeight: 1,
    marginBottom: { default: null, '[data-icon-position="top"]': "0.5rem" },
    padding: { default: null, '[data-icon-position="line"]': "calc(1em / 6)" },
    position: { default: "absolute", '[data-icon-position="top"]': "static" },
    transform: { default: "translateY(-50%)", '[data-icon-position="top"]': "none" },
    width: "1em",
  },
  cite: {
    color: tokens["--osechi-color-muted"],
    display: "block",
    fontSize: tokens["--osechi-font-size-sm"],
    fontStyle: "normal",
    lineHeight: tokens["--osechi-line-height-sm"],
    marginTop: "0.5rem",
  },
});

export type BlockquoteProps = ElementProps<
  "blockquote",
  typeof styles,
  {
    /** A decoration beside the quote, hidden from assistive technology. Its part renders only when this holds something to show. */
    icon?: JSX.Element;
    /** Where `icon` is: `start` beside the first line of the quote with no side line, `line` in a circle on the middle of the side line, or `top` above the quote beside the side line. A quote without an icon has the side line. */
    iconPosition?: (typeof iconPositions)[number];
    /** The width, height and font size of the box that holds `icon`, 24 unless given: a number of pixels or any CSS length. An icon drawn in `em` follows it, and the circle of `line` is a third wider. */
    iconSize?: VariableProp<typeof blockquoteVariables, "bq-icon-size">;
    /** The colour of the side line and the icon: a palette, a palette's shade or any CSS colour, the primary palette unless given. A palette without a shade gives the icon its shade 9, or the theme's `primaryShade` where it is a list of the theme's `colors` or a virtual colour over one. Where `iconPosition` is `line`, `color` paints the circle, a palette gives the side line its shade 3, and the icon takes the text colour that reads on the circle, or white where the theme's `autoContrast` is off. */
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
  iconPosition: defaultIconPosition,
  iconSize: 24,
});

function barePaletteOf(color: OsechiColor, theme: OsechiTheme): string | undefined {
  const named = parseThemeColor({ color, theme });
  return named.isThemeColor && named.shade === undefined ? named.color : undefined;
}

function lineColor(color: OsechiColor, theme: OsechiTheme): string {
  const palette = barePaletteOf(color, theme);
  return getThemeColor(palette === undefined ? color : `${palette}.3`, theme);
}

function iconColor(color: OsechiColor, theme: OsechiTheme): string {
  const palette = barePaletteOf(color, theme);
  const readsAtNine = palette !== undefined && hasShadesPerScheme(theme, palette);
  return getThemeColor(readsAtNine ? `${palette}.9` : color, theme);
}

const iconPositionOf = ({ iconPosition }: BlockquoteProps) =>
  iconPositions.find((position) => position === iconPosition) ?? defaultIconPosition;

type Colored = Required<Pick<BlockquoteProps, "color">>;

const sideColor = ({ color }: Colored, theme: OsechiTheme, isOnTheLine: boolean) =>
  isOnTheLine ? lineColor(color, theme) : getThemeColor(color, theme);

const iconColorAt = ({ color }: Colored, theme: OsechiTheme, isOnTheLine: boolean) =>
  isOnTheLine ? getThemeColor(color, theme) : iconColor(color, theme);

const isOnTheLineWith = (given: BlockquoteProps) =>
  rendersSomething(given.icon) && iconPositionOf(given) === "line";

const rootVariables = rootVariablesOf(blockquoteVariables, defaults, {
  variables: {
    "bq-bd": (given, theme) => sideColor(given, theme, isOnTheLineWith(given)),
    "bq-icon-color": (given, theme) => iconColorAt(given, theme, isOnTheLineWith(given)),
    "bq-icon-contrast": (given, theme) => getContrastColor({ color: given.color, theme: theme }),
    "bq-icon-size": "iconSize",
    "bq-text-wrap": "textWrap",
  },
});

export function Blockquote(rawProps: BlockquoteProps) {
  const props = withDefaults(defaults, rawProps);
  const icon = children(() => props.icon);
  const hasIcon = () => rendersSomething(icon());
  const iconPosition = () => iconPositionOf(props);
  const isOnTheLine = () => hasIcon() && iconPosition() === "line";
  const cite = children(() => props.cite);
  const { root, part } = createParts(blockquoteVariables, styles, props, {
    keep: ["children", "cite", "color", "icon", "iconPosition"],
    variables: {
      ...rootVariables.variables,
      "bq-bd": (given, theme) => sideColor(given, theme, isOnTheLine()),
      "bq-icon-color": (given, theme) => iconColorAt(given, theme, isOnTheLine()),
    },
    mod: () => ({ "icon-position": hasIcon() && iconPosition() }),
  });
  return (
    <blockquote {...root}>
      <Show when={hasIcon()}>
        <span {...part("icon")} aria-hidden="true" data-icon-position={iconPosition()}>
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
Blockquote.varsResolver = varsResolverOf(blockquoteVariables, defaults, rootVariables);
Blockquote.extend = extend<BlockquoteProps>;
Blockquote.withProps = withProps(Blockquote);
