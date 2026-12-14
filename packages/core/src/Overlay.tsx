import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { declarable } from "#/src/css-syntax.ts";
import { overlayVariables } from "#/src/Overlay.variables.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";

const styles = stylex.create({
  root: {
    alignItems: {
      default: null,
      "[data-center]": "center",
    },
    backdropFilter: "var(--overlay-filter, none)",
    backgroundColor:
      "color-mix(in srgb, var(--overlay-color, #000) calc(var(--overlay-opacity, 0.6) * 100%), transparent)",
    backgroundImage: "var(--overlay-gradient, none)",
    borderRadius: "var(--overlay-radius, 0)",
    display: {
      default: null,
      "[data-center]": "flex",
    },
    inset: 0,
    justifyContent: {
      default: null,
      "[data-center]": "center",
    },
    position: {
      default: "absolute",
      "[data-fixed]": "fixed",
    },
    zIndex: "var(--overlay-z-index, 200)",
  },
});

export type OverlayProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  {
    backgroundOpacity?: number;
    color?: string;
    blur?: number | string;
    gradient?: string;
    zIndex?: VariableProp<typeof overlayVariables, "overlay-z-index", number | string>;
    radius?: VariableProp<typeof overlayVariables, "overlay-radius">;
    center?: boolean;
    fixed?: boolean;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<OverlayProps>(overlayVariables)({ component: "div" });

function filter(blur: number | string | undefined): string | undefined {
  if (blur === undefined || blur === 0 || blur === "0") return undefined;
  return `blur(${typeof blur === "number" ? `${blur}px` : blur})`;
}

export function Overlay<T extends ValidComponent = "div">(props: OverlayProps<T>): JSX.Element;
export function Overlay(props: OverlayProps): JSX.Element;
export function Overlay<T extends ValidComponent = "div">(rawProps: OverlayProps<T>) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(overlayVariables, styles, props, {
    keep: ["backgroundOpacity", "blur", "center", "fixed", "children"],
    variables: {
      "overlay-color": "color",
      "overlay-gradient": "gradient",
      "overlay-opacity": () =>
        declarable(props.gradient) === undefined ? props.backgroundOpacity : 0,
      "overlay-filter": () => filter(props.blur),
      "overlay-radius": "radius",
      "overlay-z-index": "zIndex",
    },
    mod: () => ({ fixed: props.fixed, center: props.center }),
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return <Root {...root}>{props.children}</Root>;
}

Overlay.classes = { root: stableClass("Overlay", "root") };
Overlay.extend = extend<OverlayProps>;
const generic: <T extends ValidComponent = "div">(props: OverlayProps<T>) => JSX.Element = Overlay;
Overlay.withProps = withProps(generic);
