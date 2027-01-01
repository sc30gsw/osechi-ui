import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show, untrack } from "solid-js";
import { useAppShell } from "#/src/app-shell-context.ts";
import { createSectionHandle } from "#/src/app-shell-handle.tsx";
import { barLook } from "#/src/app-shell-section-look.ts";
import { appShellShape } from "#/src/app-shell-shape.stylex.ts";
import { appShellFooterVariables } from "#/src/AppShellFooter.variables.ts";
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
const alt = '[data-layout="alt"]';
const withLine = "[data-with-border]";

const own = stylex.create({
  root: {
    "--app-shell-covered": "env(safe-area-inset-bottom, 0px)",
    "--app-shell-footer-z-index": {
      default: "var(--app-shell-z-index)",
      [inPage]: {
        default: "calc(var(--app-shell-z-index) + 2)",
        [alt]: "var(--app-shell-z-index)",
      },
    },
    borderBlockStartWidth: { default: 0, [withLine]: appShellShape.border },
    bottom: 0,
    gridRow: { default: null, [inPage]: "3" },
    height: "calc(var(--app-shell-footer-height) + var(--app-shell-covered))",
    paddingBlockEnd: "var(--app-shell-covered)",
    transform: "var(--app-shell-footer-transform)",
    visibility: "var(--app-shell-footer-visibility)",
    zIndex: "var(--app-shell-footer-z-index)",
  },
});

const styles = withSharedLook(barLook, own);

export type AppShellFooterProps = ElementProps<
  "footer",
  typeof styles,
  {
    /** Draws a line of one pixel on the edge that faces the content. The `withBorder` of the `AppShell` unless given. */
    withBorder?: boolean;
    /** The `z-index` of the section. The `zIndex` of the `AppShell` unless given, or two above it with `mode="static"` and `layout="default"`, where the navbar and the aside go under the footer. */
    zIndex?: VariableProp<
      typeof appShellFooterVariables,
      "app-shell-footer-z-index",
      number | string
    >;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<AppShellFooterProps>(appShellFooterVariables)({});

export function AppShellFooter(rawProps: AppShellFooterProps) {
  const props = withDefaults(defaults, rawProps);
  const shell = useAppShell("AppShell.Footer");
  const handle = createSectionHandle(shell, "footer", () => root.id);
  const { root } = createParts(appShellFooterVariables, styles, props, {
    keep: ["children", "withBorder"],
    variables: { "app-shell-footer-z-index": "zIndex" },
    carried: shell.carried({ root: "footer" }),
    mod: () => shell.look(props.withBorder),
  });
  return (
    <Show when={!shell.disabled()}>
      <footer {...root} id={handle.id()} ref={[untrack(() => root.ref) ?? [], handle.ref]}>
        {props.children}
        {handle.element()}
      </footer>
    </Show>
  );
}

AppShellFooter.classes = { root: stableClass("AppShellFooter", "root") };
AppShellFooter.extend = extend<AppShellFooterProps>;
AppShellFooter.withProps = withProps(AppShellFooter);
