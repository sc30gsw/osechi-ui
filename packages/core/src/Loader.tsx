import * as stylex from "@stylexjs/stylex";
import { children, dynamicComponent, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { isRecord, sizeMod } from "#/src/box-mod.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { loaderVariables } from "#/src/Loader.variables.ts";
import { builtInLoaders, defaultLoaders, LoaderShape } from "#/src/loader-shapes.tsx";
import type { LoadersRecord, LoaderType } from "#/src/loader-types.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  givenUnder,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const spin = stylex.keyframes({
  from: { transform: "rotate(0deg)" },
  to: { transform: "rotate(360deg)" },
});

const pulse = stylex.keyframes({
  "0%, 100%": { opacity: 1, transform: "scale(1)" },
  "50%": { opacity: 0.45, transform: "scale(0.85)" },
});

const styles = stylex.create({
  root: {
    "--loader-color": primaryColors["6"],
    "--loader-size": tokens["--osechi-loader-size-md"],
    alignItems: "center",
    animationDuration: {
      default: null,
      '[data-builtin="oval"]': "0.75s",
      '[data-builtin="bars"]': "1.2s",
      '[data-builtin="dots"]': "0.9s",
    },
    animationIterationCount: "infinite",
    animationName: {
      default: null,
      '[data-builtin="oval"]': {
        default: spin,
        "@media (prefers-reduced-motion: reduce)": "none",
      },
      '[data-builtin="bars"]': {
        default: pulse,
        "@media (prefers-reduced-motion: reduce)": "none",
      },
      '[data-builtin="dots"]': {
        default: pulse,
        "@media (prefers-reduced-motion: reduce)": "none",
      },
    },
    animationTimingFunction: {
      default: "linear",
      '[data-builtin="bars"]': "cubic-bezier(0, 0.5, 0.5, 1)",
      '[data-builtin="dots"]': "ease-in-out",
    },
    display: "inline-flex",
    fill: {
      default: null,
      '[data-builtin="bars"]': "var(--loader-color)",
      '[data-builtin="dots"]': "var(--loader-color)",
    },
    flexShrink: 0,
    height: { default: null, "[data-builtin]": "var(--loader-size)" },
    justifyContent: "center",
    pointerEvents: { default: null, "[data-builtin]": "none" },
    stroke: { default: null, '[data-builtin="oval"]': "var(--loader-color)" },
    width: { default: null, "[data-builtin]": "var(--loader-size)" },
  },
});

export type LoaderProps = ElementProps<
  "span",
  typeof styles,
  {
    /** Width and height of a built-in loader: a key of the `loader-size` scale (`xs` to `xl`), a number of pixels or any CSS length. With `unstyled`, a percentage is a share of the container only when written here: through a custom property it is a share of the font size. */
    size?: VariableProp<typeof loaderVariables, "loader-size">;
    /** A palette, a palette's shade or any CSS colour. */
    color?: OsechiColor;
    /** A built-in loader (`"oval"`, `"bars"`, `"dots"`) or a key in `loaders`. A type that names neither draws the oval. */
    type?: LoaderType;
    /** Loader components keyed by `type`, added to the built-in ones. Each is drawn inside the root at its own size, and reads `--loader-size` and `--loader-color`. */
    loaders?: LoadersRecord | null;
    /** Replaces the loader with custom content at its own size. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<LoaderProps>(loaderVariables)({
  type: "oval",
});

function loaderFor(loaders: LoaderProps["loaders"], type: LoaderType) {
  return isRecord(loaders) && Object.hasOwn(loaders, type) ? loaders[type] : undefined;
}

export function Loader(rawProps: LoaderProps) {
  const props = withDefaults(defaults, rawProps);
  const resolved = children(() => props.children);
  const hasChildren = () => rendersSomething(resolved());
  const loader = () =>
    loaderFor(props.loaders, props.type) ??
    loaderFor(defaultLoaders, props.type) ??
    defaultLoaders.oval;
  const builtIn = () => builtInLoaders.find((type) => defaultLoaders[type] === loader());
  const given = (key: string) => givenUnder(props, key) ?? givenUnder(props.attributes?.root, key);
  const isHidden = () => String(given("aria-hidden")) === "true";
  const { root } = createParts(loaderVariables, styles, props, {
    keep: ["type", "loaders", "children"],
    variables: {
      "loader-size": "size",
      "loader-color": "color",
    },
    mod: () => [
      {
        type: props.type,
        builtin: hasChildren() ? undefined : builtIn(),
      },
      sizeMod(props.size),
    ],
    own: {
      get role() {
        return isHidden() ? undefined : "status";
      },
      get "aria-label"() {
        return isHidden() || given("aria-labelledby") !== undefined ? undefined : "Loading";
      },
    },
  });
  const Custom = dynamicComponent(loader);
  return (
    <span {...root}>
      <Show when={!hasChildren()} fallback={resolved()}>
        <Show when={builtIn()} fallback={<Custom />}>
          {(type) => <LoaderShape type={type()} inStyledRoot={!props.unstyled} size={props.size} />}
        </Show>
      </Show>
    </span>
  );
}

Loader.defaultLoaders = defaultLoaders;
Loader.extend = extend<LoaderProps>;
Loader.withProps = withProps(Loader);
