import { createTilt } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import { Show, untrack } from "solid-js";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { TiltContext, type TiltPart } from "#/src/tilt-context.ts";
import { edgeRatio } from "#/src/tilt-edges.ts";
import { tiltVariables } from "#/src/Tilt.variables.ts";
import { TiltLayer } from "#/src/TiltLayer.tsx";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  root: {
    "--tilt-perspective": "1000px",
    "--tilt-radius": "0px",
    display: "inline-block",
    perspective: "var(--tilt-perspective)",
  },
  content: {
    borderRadius: "var(--tilt-radius)",
    position: "relative",
    transform: {
      default:
        "rotateX(calc(var(--tilt-y) * var(--tilt-max-rotate) * 1deg)) rotateY(calc(var(--tilt-x) * var(--tilt-max-rotate) * 1deg))",
      [reducedMotion]: "none",
    },
    transformStyle: "preserve-3d",
    transitionDuration: "var(--tilt-duration)",
    transitionProperty: "transform",
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
  glare: {
    borderRadius: "inherit",
    inset: 0,
    overflow: "hidden",
    pointerEvents: "none",
    position: "absolute",
    zIndex: 1,
    "::before": {
      backgroundImage:
        "radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.45), rgba(255, 255, 255, 0) 55%)",
      content: '""',
      inset: 0,
      position: "absolute",
      transform: {
        default: "translate(calc(var(--tilt-x) * 28%), calc(var(--tilt-y) * -28%))",
        [reducedMotion]: "none",
      },
      transitionDuration: "var(--tilt-duration)",
      transitionProperty: "transform",
      transitionTimingFunction: tokens["--osechi-ease-out"],
    },
  },
});

export type TiltProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The degrees the content turns while the pointer is at an edge. On a device that reports its orientation, the content follows that instead of the pointer. */
    maxRotate?: number;
    /** How far the eye is from the content: a number of pixels or any CSS length, 1000 pixels unless given. A shorter one turns it more sharply. */
    perspective?: VariableProp<typeof tiltVariables, "tilt-perspective">;
    /** The corners of the content and its glare: a key of the `radius` scale, a number of pixels or any CSS length. */
    radius?: VariableProp<typeof tiltVariables, "tilt-radius">;
    /** Milliseconds the content takes to follow the pointer. */
    transitionDuration?: number;
    /** Milliseconds it takes to lie flat again, twice `transitionDuration` unless given. */
    resetTransitionDuration?: number;
    /** Follows the pointer over the whole page. */
    trackWindow?: boolean;
    /** Lies flat again when the pointer leaves. It does nothing with `trackWindow`. */
    resetOnLeave?: boolean;
    /** Shows a light on the content that follows the pointer. */
    withGlare?: boolean;
  },
  TiltPart
>;

const defaults = defaultsOf<TiltProps>(tiltVariables)({
  maxRotate: 15,
  resetOnLeave: true,
  transitionDuration: 150,
});

const followsThePointer = () => undefined;

const rootVariables = rootVariablesOf(tiltVariables, defaults, {
  variables: {
    "tilt-duration": followsThePointer,
    "tilt-max-rotate": "maxRotate",
    "tilt-perspective": "perspective",
    "tilt-radius": "radius",
    "tilt-x": followsThePointer,
    "tilt-y": followsThePointer,
  },
});

export function Tilt(rawProps: TiltProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const pointer = createTilt<HTMLDivElement>({
    resetOnLeave: () => props.resetOnLeave,
    trackWindow: () => props.trackWindow,
  });
  const x = () => edgeRatio(pointer.tilt());
  const y = () => edgeRatio(pointer.roll());
  const duration = () =>
    x() === 0 && y() === 0
      ? (props.resetTransitionDuration ?? props.transitionDuration * 2)
      : props.transitionDuration;
  const { root, part } = createParts(tiltVariables, styles, props, {
    keep: [
      "children",
      "maxRotate",
      "resetOnLeave",
      "resetTransitionDuration",
      "trackWindow",
      "transitionDuration",
      "withGlare",
    ],
    variables: {
      ...rootVariables.variables,
      "tilt-duration": () => `${duration()}ms`,
      "tilt-x": () => x(),
      "tilt-y": () => y(),
    },
    mod: () => ({ glare: props.withGlare, trackWindow: props.trackWindow }),
  });
  const glare = part("glare");
  return (
    <div {...root} ref={[untrack(() => root.ref) ?? [], pointer.ref]}>
      <div {...part("content")}>
        <TiltContext value={carrierOf("Tilt", props, theme, { passesUnstyled: true })}>
          {props.children}
        </TiltContext>
        <Show when={props.withGlare}>
          <div {...glare} />
        </Show>
      </div>
    </div>
  );
}

Tilt.Layer = TiltLayer;
Tilt.classes = {
  root: stableClass("Tilt", "root"),
  content: stableClass("Tilt", "content"),
  glare: stableClass("Tilt", "glare"),
  layer: stableClass("Tilt", "layer"),
};
Tilt.varsResolver = varsResolverOf(tiltVariables, defaults, rootVariables);
Tilt.extend = extend<TiltProps>;
Tilt.withProps = withProps(Tilt);
