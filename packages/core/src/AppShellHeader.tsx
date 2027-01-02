import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { useAppShell } from "#/src/app-shell-context.ts";
import { createSectionHandle } from "#/src/app-shell-handle.tsx";
import { barLook } from "#/src/app-shell-section-look.ts";
import { appShellShape } from "#/src/app-shell-shape.stylex.ts";
import { appShellHeaderVariables } from "#/src/AppShellHeader.variables.ts";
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
    "--app-shell-header-z-index": {
      default: "var(--app-shell-z-index)",
      [inPage]: appShellShape.barsInPage,
    },
    borderBlockEndWidth: { default: 0, [withLine]: appShellShape.border },
    top: 0,
    gridRow: { default: null, [inPage]: "1" },
    height: "var(--app-shell-header-height)",
    transform: "var(--app-shell-header-transform)",
    visibility: "var(--app-shell-header-visibility)",
    zIndex: "var(--app-shell-header-z-index)",
  },
});

const styles = withSharedLook(barLook, own);

export type AppShellHeaderProps = ElementProps<
  "header",
  typeof styles,
  {
    /** Draws a line of one pixel on the edge that faces the content. The `withBorder` of the `AppShell` unless given. */
    withBorder?: boolean;
    /** The `z-index` of the section. Unless given, the `zIndex` of the `AppShell`, and at least 1 with `mode="static"`. */
    zIndex?: VariableProp<
      typeof appShellHeaderVariables,
      "app-shell-header-z-index",
      number | string
    >;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<AppShellHeaderProps>(appShellHeaderVariables)({});

export function AppShellHeader(rawProps: AppShellHeaderProps) {
  const props = withDefaults(defaults, rawProps);
  const shell = useAppShell("AppShell.Header");
  const handle = createSectionHandle(shell, "header", () => root.id);
  const { root } = createParts(appShellHeaderVariables, styles, props, {
    keep: ["children", "withBorder"],
    variables: { "app-shell-header-z-index": "zIndex" },
    carried: shell.carried({ root: "header" }),
    mod: () => shell.look(props.withBorder),
  });
  return (
    <Show when={!shell.disabled()}>
      <header {...root} id={handle.id()} ref={handle.ref}>
        {props.children}
        {handle.element()}
      </header>
    </Show>
  );
}

AppShellHeader.classes = { root: stableClass("AppShellHeader", "root") };
AppShellHeader.extend = extend<AppShellHeaderProps>;
AppShellHeader.withProps = withProps(AppShellHeader);
