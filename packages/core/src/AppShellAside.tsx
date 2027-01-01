import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show, untrack } from "solid-js";
import { useAppShell } from "#/src/app-shell-context.ts";
import { createSectionHandle } from "#/src/app-shell-handle.tsx";
import { sideLook } from "#/src/app-shell-section-look.ts";
import { appShellShape } from "#/src/app-shell-shape.stylex.ts";
import { appShellAsideVariables } from "#/src/AppShellAside.variables.ts";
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
    "--app-shell-aside-z-index": "var(--app-shell-aside-layer)",
    borderInlineStartWidth: { default: 0, [withLine]: appShellShape.border },
    display: "var(--app-shell-aside-display)",
    gridColumn: { default: null, [inPage]: "3" },
    height: "var(--app-shell-aside-height)",
    insetInlineEnd: 0,
    position: "var(--app-shell-aside-position)",
    transform: "var(--app-shell-aside-transform)",
    visibility: "var(--app-shell-aside-visibility)",
    width: "var(--app-shell-aside-width)",
    zIndex: "var(--app-shell-aside-z-index)",
  },
});

const styles = withSharedLook(sideLook, own);

export type AppShellAsideProps = ElementProps<
  "aside",
  typeof styles,
  {
    /** Draws a line of one pixel on the edge that faces the content. The `withBorder` of the `AppShell` unless given. */
    withBorder?: boolean;
    /** The `z-index` of the section. Unless given, one above the `zIndex` of the `AppShell`, or one below it where the section scrolls under the header and the footer. */
    zIndex?: VariableProp<
      typeof appShellAsideVariables,
      "app-shell-aside-z-index",
      number | string
    >;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<AppShellAsideProps>(appShellAsideVariables)({});

export function AppShellAside(rawProps: AppShellAsideProps) {
  const props = withDefaults(defaults, rawProps);
  const shell = useAppShell("AppShell.Aside");
  const handle = createSectionHandle(shell, "aside", () => root.id);
  const { root } = createParts(appShellAsideVariables, styles, props, {
    keep: ["children", "withBorder"],
    variables: { "app-shell-aside-z-index": "zIndex" },
    carried: shell.carried({ root: "aside" }),
    mod: () => shell.look(props.withBorder),
  });
  return (
    <Show when={!shell.disabled()}>
      <aside {...root} id={handle.id()} ref={[untrack(() => root.ref) ?? [], handle.ref]}>
        {props.children}
        {handle.element()}
      </aside>
    </Show>
  );
}

AppShellAside.classes = { root: stableClass("AppShellAside", "root") };
AppShellAside.extend = extend<AppShellAsideProps>;
AppShellAside.withProps = withProps(AppShellAside);
