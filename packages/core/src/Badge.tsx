import type { ColorVariant } from "#/src/color-table.ts";
import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { children, Show } from "solid-js";
import { type BadgeSize, badgeSizeLengths } from "#/src/badge-size.ts";
import { badgeVariables } from "#/src/Badge.variables.ts";
import { sizeMod } from "#/src/box-mod.ts";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { isLinkOrButton } from "#/src/is-link-or-button.ts";
import { pressable } from "#/src/pressable.stylex.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { shrinks } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantBorder } from "#/src/variant-border.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const neutral = ':is([data-variant="default"], [data-variant="dot"])';
const canPress = `:is(${pressable.elements}):not(${pressable.locked})`;
const hovered = `${canPress}:hover`;
const pressed = `${canPress}:active`;

const styles = stylex.create({
  root: {
    "--badge-bd": {
      default: variantBorder.plain,
      [neutral]: "0.0625rem solid transparent",
    },
    "--badge-bg": {
      default: variantColors.background,
      [neutral]: tokens["--osechi-color-default"],
      [hovered]: { default: null, "@media (hover: hover)": "var(--osechic-badge-hover)" },
      [pressed]: "var(--osechic-badge-hover)",
    },
    "--badge-color": variantColors.color,
    "--badge-dot-color": {
      default: null,
      '[data-variant="dot"]': "var(--osechic-shade-filled)",
    },
    "--badge-fz": tokens["--osechi-font-size-xs"],
    "--badge-height": "1.5rem",
    "--badge-padding-x": "0.5rem",
    "--badge-radius": "9999px",
    "--osechic-badge-hover": {
      default: variantColors.hover,
      [neutral]: tokens["--osechi-color-default-hover"],
    },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: { default: null, [canPress]: "none" },
    alignItems: "center",
    backgroundColor: "var(--badge-bg)",
    backgroundImage: variantColors.image,
    "border-block": "var(--badge-bd)",
    "border-inline": "var(--badge-bd)",
    borderRadius: "var(--badge-radius)",
    boxSizing: "border-box",
    color: "var(--badge-color)",
    columnGap: "0.125rem",
    cursor: { default: "default", [canPress]: tokens["--osechi-cursor-type"] },
    display: {
      default: "inline-grid",
      "[data-block]": "flex",
      "[data-circle]": "flex",
    },
    flexShrink: {
      default: null,
      "[data-circle]": 0,
    },
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--badge-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    gridAutoFlow: "column",
    gridTemplateColumns: {
      default: "1fr",
      "[data-with-left-section]": "auto 1fr",
      '[data-variant="dot"]': "auto 1fr",
    },
    height: "var(--badge-height)",
    justifyContent: "center",
    lineHeight: "calc(var(--badge-height) - 0.125rem)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    overflow: "hidden",
    paddingBlock: 0,
    paddingInline: {
      default: "var(--badge-padding-x)",
      "[data-circle]": 0,
    },
    textDecoration: "none",
    transform: { default: null, [pressed]: shrinks.to97 },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "none",
      [canPress]: {
        default: "transform, background-color",
        "@media (prefers-reduced-motion: reduce)": "none",
      },
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: { default: null, [canPress]: "none" },
    width: {
      default: "fit-content",
      "[data-block]:not([data-circle])": "100%",
      "[data-circle]": "var(--badge-height)",
    },
    "::before": {
      backgroundColor: "var(--badge-dot-color)",
      borderRadius: "9999px",
      content: {
        default: null,
        '[data-variant="dot"]': '""',
      },
      flexShrink: 0,
      height: "calc(var(--badge-height) / 3.4)",
      width: "calc(var(--badge-height) / 3.4)",
    },
  },
  label: {
    overflow: "hidden",
    paddingInline: "0.125rem",
    textAlign: "center",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  section: {
    alignItems: "center",
    display: "inline-flex",
    flexShrink: 0,
    justifyContent: "center",
    maxHeight: "calc(var(--badge-height) - 0.125rem)",
  },
});

const variantsOfBadge = [
  "default",
  "dot",
  "filled",
  "light",
  "outline",
  "transparent",
  "white",
  "gradient",
] as const;

export type BadgeProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  ColorProps<(typeof variantsOfBadge)[number]> & {
    /** `xs` to `xl` sets its height, padding and font size, `md` when unset; a number of pixels or any CSS length sets all three to that length. */
    size?: VariableProp<typeof badgeVariables, "badge-height", BadgeSize>;
    /** As wide as it is high, fully round and with no padding. `radius` does nothing beside it. */
    circle?: boolean;
    radius?: VariableProp<typeof badgeVariables, "badge-radius">;
    fullWidth?: boolean;
    /** Left out with `variant="dot"`, whose dot takes its place, `unstyled` or not. */
    leftSection?: JSX.Element;
    rightSection?: JSX.Element;
    children?: JSX.Element;
  }
>;

const unlistedVariant = "filled";
const defaults = defaultsOf<BadgeProps>(badgeVariables)({
  component: "div",
  variant: unlistedVariant,
});

const isNeutral = (variant: ColorVariant) => variant === "default" || variant === "dot";

const rootVariables = rootVariablesOf(badgeVariables, defaults, {
  variables: {
    "badge-fz": (props) => badgeSizeLengths(props.size).fontSize,
    "badge-height": (props) => badgeSizeLengths(props.size).height,
    "badge-padding-x": (props) => badgeSizeLengths(props.size).paddingX,
    "badge-radius": (props) => (props.circle ? undefined : props.radius),
  },
  color: {
    variants: variantsOfBadge,
    default: unlistedVariant,
    paints: {
      "--badge-bg": (variant) => (isNeutral(variant) ? "--osechi-color-default" : "background"),
      "--badge-color": "color",
      "--badge-bd": (variant) => (isNeutral(variant) ? undefined : "line"),
      "--badge-dot-color": (variant) => (variant === "dot" ? "solid" : undefined),
    },
  } satisfies ColorOption,
});

export function Badge<T extends ValidComponent = "div">(props: BadgeProps<T>): JSX.Element;
export function Badge(props: BadgeProps): JSX.Element;
export function Badge(rawProps: BadgeProps) {
  const props = withDefaults(defaults, rawProps);
  const left = children(() => props.leftSection);
  const right = children(() => props.rightSection);
  const hasLeftSection = () => props.variant !== "dot" && rendersSomething(left());
  const hasRightSection = () => rendersSomething(right());
  const { root, part } = createParts(badgeVariables, styles, props, {
    keep: ["size", "circle", "radius", "fullWidth", "leftSection", "rightSection", "children"],
    ...rootVariables,
    isPressable: () => isLinkOrButton(props),
    mod: () => [
      sizeMod(props.size),
      {
        block: Boolean(props.fullWidth),
        circle: Boolean(props.circle),
        "with-left-section": hasLeftSection(),
        "with-right-section": hasRightSection(),
      },
    ],
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root {...root}>
      <Show when={hasLeftSection()}>
        <span {...part("section")} data-position="left">
          {left()}
        </span>
      </Show>
      <span {...part("label")}>{props.children}</span>
      <Show when={hasRightSection()}>
        <span {...part("section")} data-position="right">
          {right()}
        </span>
      </Show>
    </Root>
  );
}

Badge.classes = {
  root: stableClass("Badge", "root"),
  label: stableClass("Badge", "label"),
  section: stableClass("Badge", "section"),
};
Badge.varsResolver = varsResolverOf(badgeVariables, defaults, rootVariables);
Badge.extend = extend<BadgeProps>;
const generic: <T extends ValidComponent = "div">(props: BadgeProps<T>) => JSX.Element = Badge;
Badge.withProps = withProps(generic);
