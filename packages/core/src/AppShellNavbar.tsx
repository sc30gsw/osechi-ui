import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show, untrack } from "solid-js";
import { useAppShell } from "#/src/app-shell-context.ts";
import { createSectionHandle } from "#/src/app-shell-handle.tsx";
import { sideLook } from "#/src/app-shell-section-look.ts";
import { appShellShape } from "#/src/app-shell-shape.stylex.ts";
import { appShellNavbarVariables } from "#/src/AppShellNavbar.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";

const inPage = '[data-mode="static"]';
const withLine = "[data-with-border]";

const own = stylex.create({
  root: {
    "--app-shell-navbar-z-index": "var(--app-shell-navbar-layer)",
    borderInlineEndWidth: { default: 0, [withLine]: appShellShape.border },
    display: "var(--app-shell-navbar-display)",
    gridColumn: { default: null, [inPage]: "1" },
    height: "var(--app-shell-navbar-height)",
    insetInlineStart: 0,
    position: "var(--app-shell-navbar-position)",
    transform: "var(--app-shell-navbar-transform)",
    visibility: "var(--app-shell-navbar-visibility)",
    width: "var(--app-shell-navbar-width)",
    zIndex: "var(--app-shell-navbar-z-index)",
  },
});

const styles = withSharedLook(sideLook, own);

export type AppShellNavbarProps = ElementProps<
  "nav",
  typeof styles,
  {
    /** Draws a line of one pixel on the edge that faces the content. The `withBorder` of the `AppShell` unless given. */
    withBorder?: boolean;
    /** The `z-index` of the section. Unless given, one above the `zIndex` of the `AppShell`, or one below it where the section scrolls under the header and the footer. */
    zIndex?: VariableProp<
      typeof appShellNavbarVariables,
      "app-shell-navbar-z-index",
      number | string
    >;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<AppShellNavbarProps>(appShellNavbarVariables)({});

export function AppShellNavbar(rawProps: AppShellNavbarProps) {
  const props = withDefaults(defaults, rawProps);
  const shell = useAppShell("AppShell.Navbar");
  const handle = createSectionHandle(shell, "navbar", () => root.id);
  const { root } = createParts(appShellNavbarVariables, styles, props, {
    keep: ["children", "withBorder"],
    variables: { "app-shell-navbar-z-index": "zIndex" },
    carried: shell.carried({ root: "navbar" }),
    mod: () => shell.look(props.withBorder),
  });
  return (
    <Show when={!shell.disabled()}>
      <nav {...root} id={handle.id()} ref={[untrack(() => root.ref) ?? [], handle.ref]}>
        {props.children}
        {handle.element()}
      </nav>
    </Show>
  );
}

AppShellNavbar.classes = { root: stableClass("AppShellNavbar", "root") };
AppShellNavbar.extend = extend<AppShellNavbarProps>;
AppShellNavbar.withProps = withProps(AppShellNavbar);
