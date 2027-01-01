import * as stylex from "@stylexjs/stylex";
import { useAppShell } from "#/src/app-shell-context.ts";
import { appShellShape } from "#/src/app-shell-shape.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

const padding = "var(--app-shell-padding)";

const inPage = '[data-mode="static"]';

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    gridColumn: { default: null, [inPage]: "2" },
    gridRow: { default: null, [inPage]: "2" },
    minHeight: { default: "100dvh", [inPage]: "auto" },
    paddingBlockEnd: {
      default: `calc(var(--app-shell-footer-space) + ${padding})`,
      [inPage]: padding,
    },
    paddingBlockStart: {
      default: `calc(var(--app-shell-header-offset) + ${padding})`,
      [inPage]: padding,
    },
    paddingInlineEnd: {
      default: `calc(var(--app-shell-aside-offset) + ${padding})`,
      [inPage]: padding,
    },
    paddingInlineStart: {
      default: `calc(var(--app-shell-navbar-offset) + ${padding})`,
      [inPage]: padding,
    },
    transitionDuration: appShellShape.duration,
    transitionProperty: { default: "padding", [appShellShape.reducedMotion]: "none" },
    transitionTimingFunction: appShellShape.easing,
  },
});

export type AppShellMainProps = ElementProps<"main", typeof styles>;

const defaults = defaultsOf<AppShellMainProps>("AppShellMain")({});

export function AppShellMain(rawProps: AppShellMainProps) {
  const props = withDefaults(defaults, rawProps);
  const shell = useAppShell("AppShell.Main");
  const { root } = createParts("AppShellMain", styles, props, {
    carried: shell.carried({ root: "main" }),
    mod: () => shell.placing(),
  });
  return <main {...root} />;
}

AppShellMain.classes = { root: stableClass("AppShellMain", "root") };
AppShellMain.extend = extend<AppShellMainProps>;
AppShellMain.withProps = withProps(AppShellMain);
