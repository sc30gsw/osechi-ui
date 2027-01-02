import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { backgroundImageVariables } from "#/src/BackgroundImage.variables.ts";
import { declarable, urlOf } from "#/src/css-syntax.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { isGiven } from "#/src/is-given.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { isLinkOrButton } from "#/src/is-link-or-button.ts";
import { pressable } from "#/src/pressable.stylex.ts";
import { stableClass } from "#/src/stable-class.ts";
import { baseKey } from "#/src/style-prop-table.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { shrinks } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const nativeControl = ":is(:enabled, :disabled)";

const canPress = `:is(${pressable.elements}):not(${pressable.locked})`;
const pressed = `${canPress}:active`;

const styles = stylex.create({
  root: {
    "--background-image-radius": "initial",
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: { default: null, [canPress]: "none" },
    backgroundColor: "transparent",
    backgroundPosition: "center",
    backgroundSize: "cover",
    borderRadius: "var(--background-image-radius, 0)",
    borderStyle: "none",
    boxSizing: "border-box",
    color: "inherit",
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
    transform: { default: null, [pressed]: shrinks.to985 },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: "300ms",
    transitionProperty: {
      default: "none",
      [canPress]: {
        default: "transform, background-color",
        "@media (prefers-reduced-motion: reduce)": "none",
      },
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: { default: null, [canPress]: "none" },
    width: "100%",
  },
});

export type BackgroundImageProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** The address of the picture behind the content. A `bg` of one value takes its place. Screen readers do not announce it: put what it means in the content, and only for a root with no content use `role="img"` with an `aria-label`. */
    src: string;
    /** Square corners unless given. */
    radius?: VariableProp<typeof backgroundImageVariables, "background-image-radius">;
  }
>;

const defaults = defaultsOf<BackgroundImageProps>(backgroundImageVariables)({ component: "div" });

function hasOneBg(bg: BackgroundImageProps["bg"]) {
  const given = declarable(bg);
  if (typeof given !== "object") return given !== undefined;
  return Object.keys(given).join() === baseKey && declarable(given.base) !== undefined;
}

const rootVariables = rootVariablesOf(backgroundImageVariables, defaults, {
  variables: { "background-image-radius": "radius" },
});

export function BackgroundImage<T extends ValidComponent = "div">(
  props: BackgroundImageProps<T>,
): JSX.Element;
export function BackgroundImage(props: BackgroundImageProps): JSX.Element;
export function BackgroundImage<T extends ValidComponent = "div">(
  rawProps: BackgroundImageProps<T>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(backgroundImageVariables, styles, props, {
    isPressable: () => isLinkOrButton(props),
    keep: ["src"],
    ...rootVariables,
    winningStyle: () =>
      isGiven(props.src) && !hasOneBg(props.bg) ? { "background-image": urlOf(props.src) } : {},
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return <Root {...root} />;
}

BackgroundImage.classes = { root: stableClass("BackgroundImage", "root") };
BackgroundImage.varsResolver = varsResolverOf(backgroundImageVariables, defaults, rootVariables);
BackgroundImage.extend = extend<BackgroundImageProps>;
const generic: <T extends ValidComponent = "div">(props: BackgroundImageProps<T>) => JSX.Element =
  BackgroundImage;
BackgroundImage.withProps = withProps(generic);
