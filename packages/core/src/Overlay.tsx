import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { declarable } from "#/src/css-syntax.ts";
import { isGiven } from "#/src/is-given.ts";
import { overlayVariables } from "#/src/Overlay.variables.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { remOf } from "#/src/scale.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";

const styles = stylex.create({
  root: {
    "--overlay-z-index": "initial",
    alignItems: {
      default: null,
      "[data-center]": "center",
    },
    backdropFilter: "var(--overlay-filter, none)",
    WebkitBackdropFilter: "var(--overlay-filter, none)",
    backgroundColor:
      "color-mix(in srgb, var(--overlay-color, #000) calc(var(--overlay-opacity, 0.6) * 100%), transparent)",
    backgroundImage: "var(--overlay-gradient, none)",
    borderRadius: "var(--overlay-radius, 0)",
    boxSizing: "border-box",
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

type Paint = Readonly<Partial<Record<"color" | "opacity" | "gradient", string | number>>>;

const unpainted: Paint = { color: "initial", opacity: "initial", gradient: "initial" };

function paintOf(props: Pick<OverlayProps, "color" | "backgroundOpacity" | "gradient">): Paint {
  const gradient = declarable(props.gradient);
  if (gradient !== undefined) return { ...unpainted, gradient, opacity: 0 };
  if (!isGiven(props.color) && !isGiven(props.backgroundOpacity)) return {};
  const color = declarable(props.color);
  const opacity = declarable(props.backgroundOpacity);
  return {
    ...unpainted,
    ...(color === undefined ? {} : { color }),
    ...(opacity === undefined ? {} : { opacity }),
  };
}

function filterOf(blur: number | string | undefined, theme: OsechiTheme): string | undefined {
  const given = declarable(blur);
  if (given === undefined || given === 0) return undefined;
  const pixels = Number(given);
  return `blur(${Number.isNaN(pixels) ? given : remOf(pixels, theme)})`;
}

export function Overlay<T extends ValidComponent = "div">(props: OverlayProps<T>): JSX.Element;
export function Overlay(props: OverlayProps): JSX.Element;
export function Overlay<T extends ValidComponent = "div">(rawProps: OverlayProps<T>) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const { root } = createParts(overlayVariables, styles, props, {
    keep: ["backgroundOpacity", "blur", "center", "color", "fixed", "gradient", "children"],
    variables: {
      "overlay-color": () => paintOf(props).color,
      "overlay-gradient": () => paintOf(props).gradient,
      "overlay-opacity": () => paintOf(props).opacity,
      "overlay-filter": () => filterOf(props.blur, theme()),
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
