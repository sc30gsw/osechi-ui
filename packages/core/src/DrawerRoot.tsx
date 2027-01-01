import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import {
  createDrawerBase,
  type DrawerPart,
  drawerRootDefaults,
  drawerRootPropNames,
  type DrawerRootOwnProps,
} from "#/src/drawer-base.ts";
import { DrawerContext } from "#/src/drawer-context.ts";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import { drawerRootVariables } from "#/src/DrawerRoot.variables.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--drawer-offset": "0px",
    "--drawer-radius": "initial",
    "--drawer-size": tokens["--osechi-drawer-size-md"],
    "--mb-padding": "initial",
    "--mb-shadow": "initial",
    "--mb-z-index": "200",
    display: "contents",
  },
});

export type DrawerRootProps = ElementProps<"div", typeof styles, DrawerRootOwnProps, DrawerPart>;

const defaults = defaultsOf<DrawerRootProps>(drawerRootVariables)(drawerRootDefaults);

const rootVariables = rootVariablesOf(drawerRootVariables, defaults, {
  variables: {
    "drawer-size": (given) => (given.size === "auto" ? "fit-content" : given.size),
    "drawer-offset": "offset",
    "drawer-radius": "radius",
    "mb-padding": "padding",
    "mb-shadow": "shadow",
    "mb-z-index": "zIndex",
  },
});

export function DrawerRoot(rawProps: DrawerRootProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const base = createDrawerBase(props);
  const { root } = createParts(drawerRootVariables, styles, props, {
    ...rootVariables,
    mod: () => [sizeMod(props.size), base.layoutMod()],
    keep: ["children", ...drawerRootPropNames],
    hiddenByStyle: base.hiddenByStyle,
    keptStyle: base.motion,
  });
  return (
    <OptionalPortal {...props.portalProps} withinPortal={props.withinPortal}>
      <div {...root}>
        <DrawerContext
          value={{
            ...base,
            carried: carrierOf("DrawerRoot", props, theme, { passesUnstyled: true }),
          }}
        >
          {props.children}
        </DrawerContext>
      </div>
    </OptionalPortal>
  );
}

DrawerRoot.classes = {
  root: stableClass("DrawerRoot", "root"),
  overlay: stableClass("DrawerRoot", "overlay"),
  content: stableClass("DrawerRoot", "content"),
  handle: stableClass("DrawerRoot", "handle"),
  viewport: stableClass("DrawerRoot", "viewport"),
  header: stableClass("DrawerRoot", "header"),
  title: stableClass("DrawerRoot", "title"),
  close: stableClass("DrawerRoot", "close"),
  body: stableClass("DrawerRoot", "body"),
  footer: stableClass("DrawerRoot", "footer"),
};
DrawerRoot.varsResolver = varsResolverOf(drawerRootVariables, defaults, rootVariables);
DrawerRoot.extend = extend<DrawerRootProps>;
DrawerRoot.withProps = withProps(DrawerRoot);
