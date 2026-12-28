import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { createMemo, createSignal, onSettled, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { imageVariables } from "#/src/Image.variables.ts";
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
    borderRadius: "var(--image-radius, 0)",
    boxSizing: "border-box",
    display: "block",
    font: { default: null, ":is(:enabled, :disabled)": "inherit" },
    objectFit: "var(--image-object-fit, cover)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    width: "100%",
  },
});

export type ImageProps<T extends ValidComponent = "img"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** The image to show. A new one is tried from the start, also after the one before it failed. */
    src?: string;
    /** The image shown in place of `src` when `src` is empty or fails to load. */
    fallbackSrc?: string;
    /** How the image fills its box when their proportions differ, `cover` unless given. */
    fit?: JSX.CSSProperties["object-fit"];
    /** Square corners unless given. */
    radius?: VariableProp<typeof imageVariables, "image-radius">;
    /** Takes none: an `img` holds no content. */
    children?: never;
  }
>;

const defaults = defaultsOf<ImageProps>(imageVariables)({ component: "img" });

function reloadIfFailedBeforeHydration(image: unknown) {
  if (!(image instanceof HTMLImageElement) || !image.complete || image.naturalWidth > 0) return;
  const src = image.getAttribute("src");
  if (src !== null) image.setAttribute("src", src);
}

export function Image<T extends ValidComponent = "img">(props: ImageProps<T>): JSX.Element;
export function Image(props: ImageProps): JSX.Element;
export function Image(rawProps: ImageProps) {
  const props = withDefaults(defaults, rawProps);
  const attempt = createMemo<{ readonly src: string | undefined }>((before) => {
    const src = props.src;
    return before !== undefined && before.src === src ? before : { src };
  });
  const [failed, setFailed] = createSignal<object>();
  const showsFallback = () =>
    Boolean(props.fallbackSrc) && (!attempt().src || failed() === attempt());
  const { root } = createParts(imageVariables, styles, props, {
    keep: ["children", "fallbackSrc", "onError", "src"],
    variables: { "image-object-fit": "fit", "image-radius": "radius" },
    mod: () => ({ fallback: showsFallback() }),
  });
  let image: unknown;
  onSettled(() => reloadIfFailedBeforeHydration(image));
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root
      {...root}
      ref={[(element: unknown) => (image = element), untrack(() => root.ref) ?? []]}
      src={(showsFallback() ? props.fallbackSrc : attempt().src) || undefined}
      onError={(event: Event) => {
        const failing = attempt();
        callHandler(props.onError, event);
        setFailed(failing);
      }}
    />
  );
}

Image.classes = { root: stableClass("Image", "root") };
Image.extend = extend<ImageProps>;
const generic: <T extends ValidComponent = "img">(props: ImageProps<T>) => JSX.Element = Image;
Image.withProps = withProps(generic);
