import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { fieldOnASurface } from "#/src/field-ground.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { paperVariables } from "#/src/Paper.variables.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { isLinkOrButton } from "#/src/is-link-or-button.ts";
import { pressable, pressedColors } from "#/src/pressable.stylex.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { ScaleKey, VariableProp } from "#/src/style-props.ts";
import { shrinks } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const nativeControl = ":is(:enabled, :disabled)";

const canPress = `:is(${pressable.elements}):not(${pressable.locked})`;
const hovered = `${canPress}:hover`;
const pressed = `${canPress}:active`;

const styles = stylex.create({
  root: {
    "--paper-radius": "initial",
    "--paper-shadow": "initial",
    "--osechi-input-fill": fieldOnASurface.fill,
    "--osechi-input-edge": fieldOnASurface.edge,
    "--osechi-input-grey-ground": fieldOnASurface.grey,
    "--osechi-color-muted": {
      default: null,
      [hovered]: {
        default: null,
        "@media (hover: hover)": pressedColors["--osechic-muted-on-press"],
      },
      [pressed]: pressedColors["--osechic-muted-on-press"],
    },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: { default: null, [canPress]: "none" },
    backgroundColor: {
      default: tokens["--osechi-color-surface"],
      [hovered]: {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-surface-tertiary"],
      },
      [pressed]: tokens["--osechi-color-surface-tertiary"],
    },
    borderColor: tokens["--osechi-color-border"],
    borderRadius: `var(--paper-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]})))`,
    borderStyle: {
      default: "none",
      "[data-with-border]": "solid",
    },
    borderWidth: "0.0625rem",
    boxShadow: "var(--paper-shadow, none)",
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    cursor: { default: null, [canPress]: tokens["--osechi-cursor-type"] },
    display: "block",
    font: {
      default: null,
      [nativeControl]: "inherit",
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    textDecoration: "none",
    touchAction: "manipulation",
    transform: { default: null, [pressed]: shrinks.to985 },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: "300ms, 150ms",
    transitionProperty: {
      default: "none",
      [canPress]: {
        default: "transform, background-color",
        "@media (prefers-reduced-motion: reduce)": "none",
      },
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: { default: null, [canPress]: "none" },
  },
});

export type PaperProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** A key of the `shadow` scale or any CSS `box-shadow`. No shadow unless given. */
    shadow?: VariableProp<
      typeof paperVariables,
      "paper-shadow",
      ScaleKey<"shadow"> | (string & {})
    >;
    /** The theme's `defaultRadius` unless given, and the `3xl` radius up to 2rem when the theme has none. */
    radius?: VariableProp<typeof paperVariables, "paper-radius">;
    /** Draws a border of one pixel around the surface. */
    withBorder?: boolean;
  }
>;

const defaults = defaultsOf<PaperProps>(paperVariables)({ component: "div" });

const rootVariables = rootVariablesOf(paperVariables, defaults, {
  variables: { "paper-radius": "radius", "paper-shadow": "shadow" },
});

export function Paper<T extends ValidComponent = "div">(props: PaperProps<T>): JSX.Element;
export function Paper(props: PaperProps): JSX.Element;
export function Paper<T extends ValidComponent = "div">(rawProps: PaperProps<T>) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(paperVariables, styles, props, {
    isPressable: () => isLinkOrButton(props),
    keep: ["withBorder"],
    ...rootVariables,
    mod: () => ({ withBorder: props.withBorder }),
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return <Root {...root} />;
}

Paper.classes = { root: stableClass("Paper", "root") };
Paper.varsResolver = varsResolverOf(paperVariables, defaults, rootVariables);
Paper.extend = extend<PaperProps>;
const generic: <T extends ValidComponent = "div">(props: PaperProps<T>) => JSX.Element = Paper;
Paper.withProps = withProps(generic);
