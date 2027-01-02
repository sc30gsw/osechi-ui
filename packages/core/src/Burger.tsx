import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { burgerVariables } from "#/src/Burger.variables.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { isNamedSize } from "#/src/named-size.ts";
import { givenUnder } from "#/src/part-attributes.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { shrinks, statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { UnstyledButton } from "#/src/UnstyledButton.tsx";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const closedStates = ["x", "rightArrow", "leftArrow"] as const;

const side = `calc(var(--burger-size) + ${tokens["--osechi-spacing-xs"]})`;

const toArrowEnd = "calc(var(--burger-line-size) / 2)";
const toMiddle = "calc(var(--burger-size) / 3 + var(--burger-line-size) / 2)";

const forcedColors = "@media (forced-colors: active)";

const line = {
  display: "block",
  height: "var(--burger-line-size)",
  transitionDuration: `var(--burger-transition-duration, ${tokens["--osechi-duration-normal"]})`,
  transitionProperty: {
    default: "background-color, transform, transform-origin",
    "@media (prefers-reduced-motion: reduce)": "none",
  },
  transitionTimingFunction: `var(--burger-transition-timing-function, ${tokens["--osechi-ease-smooth"]})`,
  width: "var(--burger-size)",
} as const;

const outerLine = {
  ...line,
  backgroundColor: { default: "var(--burger-color)", [forcedColors]: "ButtonText" },
  content: '""',
  insetInlineStart: 0,
  position: "absolute",
} as const;

const styles = stylex.create({
  root: {
    "--burger-color": tokens["--osechi-color-text"],
    "--burger-line-size": "calc(var(--burger-size) / 12)",
    "--burger-size": {
      default: "1.5rem",
      '[data-size="xs"]': "0.75rem",
      '[data-size="sm"]': "1.125rem",
      '[data-size="lg"]': "2.125rem",
      '[data-size="xl"]': "2.625rem",
    },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      ":hover:not(:disabled)": {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default"],
      },
      ":active:not(:disabled)": tokens["--osechi-color-default"],
    },
    borderRadius: `var(${defaultRadius.property}, 9999px)`,
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
    },
    height: side,
    justifyContent: "center",
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
    },
    paddingBlock: `calc(${tokens["--osechi-spacing-xs"]} / 2)`,
    paddingInline: `calc(${tokens["--osechi-spacing-xs"]} / 2)`,
    position: "relative",
    transform: {
      default: null,
      ":active:not(:disabled)": shrinks.to95,
    },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}`,
    userSelect: "none",
    width: side,
    "::after": {
      content: '""',
      inset: `min(0px, calc((${side} - ${targetSize.minimum}) / 2))`,
      position: "absolute",
    },
  },
  burger: {
    ...line,
    backgroundColor: {
      default: "var(--burger-color)",
      [forcedColors]: {
        default: "ButtonText",
        '[data-opened][data-closed-state="x"]': "transparent",
      },
      '[data-opened][data-closed-state="x"]': "transparent",
    },
    flexShrink: 0,
    position: "relative",
    userSelect: "none",
    "::before": {
      ...outerLine,
      top: "calc(var(--burger-size) / -3)",
      transform: {
        default: null,
        '[data-opened][data-closed-state="x"]':
          "translateY(calc(var(--burger-size) / 3)) rotate(45deg)",
        '[data-opened][data-closed-state="leftArrow"]': `translate(calc(-1 * ${toArrowEnd}), ${toMiddle}) rotate(-45deg) scaleX(0.5)`,
        '[data-opened][data-closed-state="rightArrow"]': `translate(${toArrowEnd}, ${toMiddle}) rotate(45deg) scaleX(0.5)`,
      },
      transformOrigin: {
        default: "center",
        '[data-closed-state="leftArrow"]': "left top",
        '[data-closed-state="rightArrow"]': "right top",
      },
    },
    "::after": {
      ...outerLine,
      top: "calc(var(--burger-size) / 3)",
      transform: {
        default: null,
        '[data-opened][data-closed-state="x"]':
          "translateY(calc(var(--burger-size) / -3)) rotate(-45deg)",
        '[data-opened][data-closed-state="leftArrow"]': `translate(calc(-1 * ${toArrowEnd}), calc(-1 * ${toMiddle})) rotate(45deg) scaleX(0.5)`,
        '[data-opened][data-closed-state="rightArrow"]': `translate(${toArrowEnd}, calc(-1 * ${toMiddle})) rotate(-45deg) scaleX(0.5)`,
      },
      transformOrigin: {
        default: "center",
        '[data-closed-state="leftArrow"]': "left bottom",
        '[data-closed-state="rightArrow"]': "right bottom",
      },
    },
  },
});

export type BurgerProps = ElementProps<
  "button",
  typeof styles,
  {
    /** Turns the three lines into the icon that `closedState` names. The app owns it, so change it in `onClick`. When given, it is also the button's `aria-expanded`. */
    opened?: boolean;
    /** The icon shown while `opened` is true: a cross, or an arrow that points right or left in either writing direction. */
    closedState?: (typeof closedStates)[number];
    /** Width of the lines, which are a third of it apart, `md` unless given: `xs` to `xl`, a number of pixels or any CSS length. The button is a square `--osechi-spacing-xs` wider. */
    size?: VariableProp<
      typeof burgerVariables,
      "burger-size",
      "xs" | "sm" | "md" | "lg" | "xl" | number | (string & {})
    >;
    /** Height of each line, a twelfth of `size` unless given: a number of pixels or any CSS length. 0 counts as not given. */
    lineSize?: VariableProp<typeof burgerVariables, "burger-line-size">;
    /** Colour of the lines, `--osechi-color-text` unless given: a palette, a palette's shade or any CSS colour. */
    color?: OsechiColor;
    /** How long the lines take to turn, in milliseconds, `--osechi-duration-normal` unless given. Under `prefers-reduced-motion: reduce` they change at once. */
    transitionDuration?: number;
    /** Any `transition-timing-function`, `--osechi-ease-smooth` unless given. */
    transitionTimingFunction?: string;
    /** Rendered after the lines, such as a `VisuallyHidden` that names the button. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<BurgerProps>(burgerVariables)({ closedState: "x" });

const rootVariables = rootVariablesOf(burgerVariables, defaults, {
  variables: {
    "burger-color": "color",
    "burger-line-size": (props) => props.lineSize || undefined,
    "burger-size": (props) => (isNamedSize(props.size) ? undefined : props.size),
    "burger-transition-duration": (props) =>
      typeof props.transitionDuration === "number" ? `${props.transitionDuration}ms` : undefined,
    "burger-transition-timing-function": "transitionTimingFunction",
  },
});

export function Burger(rawProps: BurgerProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(burgerVariables, styles, props, {
    keep: ["children", "closedState", "lineSize", "opened", "size", "transitionDuration"],
    ...rootVariables,
    mod: () => sizeMod(props.size),
    attributesOf: {
      burger: () => ({
        "data-closed-state": props.closedState,
        "data-opened": props.opened,
      }),
    },
    isPressable: () => !props.disabled,
    own: {
      get "aria-expanded"() {
        const given = givenUnder(props.attributes?.root, "aria-expanded");
        if (props.opened === undefined || given !== undefined) return undefined;
        return props.opened ? "true" : "false";
      },
    },
    wraps: [],
  });
  const lines = part("burger");
  const content = children(() => (
    <>
      <div {...lines} />
      {props.children}
    </>
  ));
  return (
    <UnstyledButton {...root} unstyled={props.unstyled}>
      {content()}
    </UnstyledButton>
  );
}

Burger.classes = {
  root: stableClass("Burger", "root"),
  burger: stableClass("Burger", "burger"),
};
Burger.varsResolver = varsResolverOf(burgerVariables, defaults, rootVariables);
Burger.extend = extend<BurgerProps>;
Burger.withProps = withProps(Burger);
