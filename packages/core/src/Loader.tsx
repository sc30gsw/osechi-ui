import * as stylex from "@stylexjs/stylex";
import { children } from "solid-js";
import type { JSX } from "@solidjs/web";
import { isRecord, sizeMod } from "#/src/box-mod.ts";
import { primaryName } from "#/src/color-table.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { declarable } from "#/src/css-syntax.ts";
import { loaderVariables } from "#/src/Loader.variables.ts";
import { LoaderRoot } from "#/src/loader-root.tsx";
import { defaultLoaders, isBuiltInLoader } from "#/src/loader-shapes.tsx";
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
import { compiledClass } from "#/src/part-sources.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--loader-size": tokens["--osechi-loader-size-md"],
    alignItems: { default: null, "[data-builtin]": "center" },
    display: { default: null, "[data-builtin]": "inline-flex" },
    fill: {
      default: null,
      '[data-builtin="bars"]': "var(--loader-color)",
      '[data-builtin="dots"]': "var(--loader-color)",
    },
    flexShrink: { default: null, "[data-builtin]": 0 },
    height: { default: null, "[data-builtin]": "var(--loader-size)" },
    justifyContent: { default: null, "[data-builtin]": "center" },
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
    /** A palette, at the theme's `primaryShade`, a palette's shade or any CSS colour. The primary palette unless given. */
    color?: OsechiColor;
    /** A built-in loader (`"oval"`, `"bars"`, `"dots"`) or a key in `loaders`. A type that names neither draws the oval. */
    type?: LoaderType;
    /** Loader components keyed by `type`, added to the built-in ones. Each is the root, at its own size. Spread the props it is given on its element: they hold the `class`, the `style` with `--loader-size` and `--loader-color`, the `role` and the name, and what it does not spread is lost. Put a class of your own beside `root.class` in an array, `class={[root.class, "mine"]}`: a template string or an object key loses the look, because `root.class` is a nested array. `ref` receives that element, though its type names the `<span>` of a built-in loader. */
    loaders?: LoadersRecord | null;
    /** Replaces the loader with custom content, in a `<div>` as wide as its container. `ref` receives the `<div>`, though its type names a `<span>`. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<LoaderProps>(loaderVariables)({
  type: "oval",
});

function loaderFor(loaders: LoaderProps["loaders"], type: LoaderType) {
  return isRecord(loaders) && Object.hasOwn(loaders, type) ? loaders[type] : undefined;
}

function colorOf(props: { color?: string; unstyled?: boolean }): string | undefined {
  return declarable(props.color) ?? (props.unstyled === true ? undefined : primaryName);
}

const rootVariables = rootVariablesOf(loaderVariables, defaults, {
  variables: {
    "loader-size": "size",
    "loader-color": colorOf,
  },
});

export function Loader(rawProps: LoaderProps) {
  const props = withDefaults(defaults, rawProps);
  const resolved = children(() => props.children);
  const hasChildren = () => rendersSomething(resolved());
  const loader = () =>
    loaderFor(props.loaders, props.type) ?? (isBuiltInLoader(props.type) ? props.type : "oval");
  const given = (key: string) => givenUnder(props, key) ?? givenUnder(props.attributes?.root, key);
  const isHidden = () => String(given("aria-hidden")) === "true";
  const isPresentational = () => ["none", "presentation"].includes(String(given("role")));
  const { root } = createParts(loaderVariables, styles, props, {
    keep: ["color", "type", "loaders", "children", "variant"],
    ...rootVariables,
    mod: () => [
      { type: props.type },
      hasChildren() ? {} : [{ variant: props.variant }, sizeMod(props.size)],
    ],
    own: {
      get role() {
        return isHidden() ? undefined : "status";
      },
      get "aria-label"() {
        return isHidden() || isPresentational() || given("aria-labelledby") !== undefined
          ? undefined
          : "Loading";
      },
    },
  });
  return (
    <LoaderRoot
      root={root}
      loader={loader()}
      content={hasChildren() ? resolved() : undefined}
      drawing={{
        unstyled: props.unstyled,
        size: props.size,
        rootClass: compiledClass(styles.root),
      }}
    />
  );
}

Loader.defaultLoaders = defaultLoaders;
Loader.varsResolver = varsResolverOf(loaderVariables, defaults, rootVariables);
Loader.extend = extend<LoaderProps>;
Loader.withProps = withProps(Loader);
