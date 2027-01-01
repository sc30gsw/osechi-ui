import type { JSX } from "@solidjs/web";
import {
  createColorScheme,
  createComputedColorScheme,
  createEnv,
  IconButton,
  type IconButtonProps,
} from "@osechi/core";
import {
  callHandler,
  createAcceptsColorScheme,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClassesLike,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import * as stylex from "@stylexjs/stylex";
import { canGrowACircle } from "#/src/internal-circle.ts";
import { createSchemeChanger } from "#/src/internal-scheme-changer.ts";
import { SchemeIcon } from "#/src/internal-scheme-icons.tsx";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    ColorSchemeToggle: ColorSchemeToggleProps;
  }
}

const styles = stylex.create({ root: {} });

export type ColorSchemeToggleProps = ElementProps<
  "button",
  typeof styles,
  {
    /** The name, such as "Dark mode". It stays the same in both schemes, because `aria-pressed` says whether the dark one is on. */
    "aria-label": string;
    /** Given `false`, the scheme changes at once. So it does for a user who prefers reduced motion, and in a browser with no view transitions. */
    animated?: boolean;
    /** How long the circle grows, in milliseconds. At 0 the scheme changes at once. */
    transitionDuration?: number;
    /** Shown in the light scheme, a sun unless given. */
    lightIcon?: JSX.Element;
    /** Shown in the dark scheme, a moon unless given. */
    darkIcon?: JSX.Element;
    /** Takes no press. It is also disabled while the provider's `forceColorScheme` holds the scheme. */
    disabled?: boolean;
    size?: IconButtonProps["size"];
    radius?: IconButtonProps["radius"];
    variant?: IconButtonProps["variant"];
    color?: IconButtonProps["color"];
    gradient?: IconButtonProps["gradient"];
    autoContrast?: IconButtonProps["autoContrast"];
    loading?: IconButtonProps["loading"];
    loaderProps?: IconButtonProps["loaderProps"];
    children?: never;
  },
  Exclude<keyof typeof IconButton.classes, "root">
>;

const defaults = defaultsOf<ColorSchemeToggleProps>("ColorSchemeToggle")({
  animated: true,
  transitionDuration: 400,
});

/** A button that turns the dark scheme on and off. The new scheme spreads over the page as a circle from the button. */
export function ColorSchemeToggle(rawProps: ColorSchemeToggleProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { toggleColorScheme } = createColorScheme();
  const scheme = createComputedColorScheme();
  const acceptsChange = createAcceptsColorScheme();
  const env = createEnv();
  const changeInACircle = createSchemeChanger(toggleColorScheme);
  const { root } = createParts("ColorSchemeToggle", styles, props, {
    keep: [
      "animated",
      "transitionDuration",
      "lightIcon",
      "darkIcon",
      "children",
      "disabled",
      "aria-pressed",
    ],
    wraps: Object.keys(IconButton.classes),
  });
  const isStill = () =>
    !props.animated || !(props.transitionDuration > 0) || env() === "test" || !canGrowACircle();
  return (
    <IconButton
      {...root}
      size={props.size}
      disabled={props.disabled || !acceptsChange()}
      aria-pressed={scheme() === "dark" ? "true" : "false"}
      onClick={(event) => {
        callHandler(props.onClick, event);
        if (event.defaultPrevented) return;
        if (isStill()) toggleColorScheme();
        else changeInACircle(event.currentTarget, event, props.transitionDuration);
      }}
    >
      <SchemeIcon scheme="light" icon={props.lightIcon} unstyled={Boolean(props.unstyled)} />
      <SchemeIcon scheme="dark" icon={props.darkIcon} unstyled={Boolean(props.unstyled)} />
    </IconButton>
  );
}

ColorSchemeToggle.classes = stableClassesLike("ColorSchemeToggle", IconButton.classes);
ColorSchemeToggle.extend = extend<ColorSchemeToggleProps>;
ColorSchemeToggle.withProps = withProps(ColorSchemeToggle);
