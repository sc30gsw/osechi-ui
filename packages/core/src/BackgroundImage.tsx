import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { backgroundImageVariables } from "#/src/BackgroundImage.variables.ts";
import { urlOf } from "#/src/css-syntax.ts";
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
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";

const nativeControl = ":is(:enabled, :disabled)";

const fill = { size: "cover", position: "center" } as const;

const styles = stylex.create({
  root: {
    "--background-image-radius": "initial",
    backgroundPosition: fill.position,
    backgroundSize: fill.size,
    borderRadius: "var(--background-image-radius, 0)",
    borderStyle: "none",
    boxSizing: "border-box",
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
    width: "100%",
  },
});

export type BackgroundImageProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** The address of the picture behind the content. Screen readers do not announce it: when it says something the content does not, give the root `role="img"` and an `aria-label`, or use `Image`. */
    src: string;
    /** Square corners unless given. */
    radius?: VariableProp<typeof backgroundImageVariables, "background-image-radius">;
  }
>;

const defaults = defaultsOf<BackgroundImageProps>(backgroundImageVariables)({ component: "div" });

function fillUnderBg(props: Pick<BackgroundImageProps, "bg" | "bgp" | "bgsz" | "unstyled">) {
  if (!isGiven(props.bg) || props.unstyled) return {};
  return {
    ...(isGiven(props.bgsz) ? {} : { "background-size": fill.size }),
    ...(isGiven(props.bgp) ? {} : { "background-position": fill.position }),
  };
}

export function BackgroundImage<T extends ValidComponent = "div">(
  props: BackgroundImageProps<T>,
): JSX.Element;
export function BackgroundImage(props: BackgroundImageProps): JSX.Element;
export function BackgroundImage<T extends ValidComponent = "div">(
  rawProps: BackgroundImageProps<T>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(backgroundImageVariables, styles, props, {
    keep: ["src"],
    variables: { "background-image-radius": "radius" },
    keptStyle: () => fillUnderBg(props),
    winningStyle: () => (isGiven(props.src) ? { "background-image": urlOf(props.src) } : {}),
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return <Root {...root} />;
}

BackgroundImage.classes = { root: stableClass("BackgroundImage", "root") };
BackgroundImage.extend = extend<BackgroundImageProps>;
const generic: <T extends ValidComponent = "div">(props: BackgroundImageProps<T>) => JSX.Element =
  BackgroundImage;
BackgroundImage.withProps = withProps(generic);
