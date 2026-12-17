import * as stylex from "@stylexjs/stylex";
import { children, dynamicComponent, Match, Show, Switch } from "solid-js";
import type { JSX } from "@solidjs/web";
import { isRecord, sizeMod } from "#/src/box-mod.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { loaderVariables } from "#/src/Loader.variables.ts";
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
      '[data-builtin="oval"]': "0.8s",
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
    flexShrink: 0,
    height: "var(--loader-size)",
    justifyContent: "center",
    pointerEvents: "none",
    stroke: "var(--loader-color)",
    width: "var(--loader-size)",
  },
});

export type LoaderProps = ElementProps<
  "span",
  typeof styles,
  {
    /** Width and height: a key of the `loader-size` scale (`xs` to `xl`), a number of pixels or any CSS length. */
    size?: VariableProp<typeof loaderVariables, "loader-size">;
    /** A palette, a palette's shade or any CSS colour. */
    color?: OsechiColor;
    /** Built-in loader (`"oval"`, `"bars"`, `"dots"`) or a key in `loaders`. */
    type?: LoaderType;
    /** Custom loader components keyed by `type`. */
    loaders?: LoadersRecord | null;
    /** Replaces the loader with custom content. */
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
  const hasCustomLoader = () => loaderFor(props.loaders, props.type) !== undefined;
  const builtInType = () => (props.type === "bars" || props.type === "dots" ? props.type : "oval");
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
        builtin: !hasChildren() && !hasCustomLoader() ? builtInType() : undefined,
      },
      sizeMod(props.size),
    ],
    own: {
      get role() {
        return isHidden() ? undefined : "status";
      },
      get "aria-label"() {
        return isHidden() || given("aria-labelledby") !== undefined
          ? undefined
          : "Loading";
      },
    },
  });
  const Custom = dynamicComponent(() => loaderFor(props.loaders, props.type));
  return (
    <span {...root}>
      <Show when={!hasChildren()} fallback={resolved()}>
        <Show when={!hasCustomLoader()} fallback={<Custom />}>
          <Switch
            fallback={
              <svg aria-hidden="true" viewBox="0 0 24 24" width="100%" height="100%" fill="none">
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="var(--loader-color)"
                  stroke-width="3"
                  stroke-opacity="0.25"
                />
                <path
                  d="M12 3a9 9 0 0 1 9 9"
                  stroke="var(--loader-color)"
                  stroke-width="3"
                  stroke-linecap="round"
                />
              </svg>
            }
          >
            <Match when={props.type === "bars"}>
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                width="100%"
                height="100%"
                fill="var(--loader-color)"
              >
                <rect x="2" y="4" width="8" height="28" rx="2" />
                <rect x="14" y="8" width="8" height="20" rx="2" />
                <rect x="26" y="4" width="8" height="28" rx="2" />
              </svg>
            </Match>
            <Match when={props.type === "dots"}>
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                width="100%"
                height="100%"
                fill="var(--loader-color)"
              >
                <circle cx="6" cy="18" r="4" />
                <circle cx="18" cy="18" r="4" />
                <circle cx="30" cy="18" r="4" />
              </svg>
            </Match>
          </Switch>
        </Show>
      </Show>
    </span>
  );
}

Loader.extend = extend<LoaderProps>;
Loader.withProps = withProps(Loader);
