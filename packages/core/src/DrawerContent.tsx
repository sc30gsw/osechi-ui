import * as stylex from "@stylexjs/stylex";
import { children, Show, untrack } from "solid-js";
import { useDrawer } from "#/src/drawer-context.ts";
import type { DrawerPartTransitionProps } from "#/src/drawer-motion.ts";
import { fieldOnASurface } from "#/src/field-ground.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { ModalScrollArea } from "#/src/modal-scroll-area.tsx";
import { drawerContentVariables } from "#/src/DrawerContent.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { ScaleKey, VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--drawer-gap": {
      default: "var(--drawer-offset, 0px)",
      "[data-full-screen]": "0px",
    },
    "--drawer-extent": {
      default: "(100% - 2 * var(--drawer-gap))",
      ':is([data-position="top"], [data-position="bottom"])':
        "(100% - 2 * var(--drawer-gap) - var(--keyboard-inset, 0px))",
    },
    "--drawer-shape": {
      default: "0px",
      ':is([data-position="top"], [data-position="bottom"])': `min(2rem, ${tokens["--osechi-radius-2xl"]})`,
    },
    "--drawer-page-corner": {
      default: "var(--drawer-content-radius, var(--drawer-radius, var(--drawer-shape)))",
      "[data-full-screen]": "0px",
    },
    "--drawer-side-corner": {
      default: "var(--drawer-content-radius, var(--drawer-radius, 0px))",
      "[data-full-screen]": "0px",
    },
    "--drawer-most": {
      default: "calc(100dvh - 2 * var(--drawer-gap))",
      ':is([data-position="top"], [data-position="bottom"])[data-auto-size]':
        "min(85dvh, 100dvh - 2 * var(--drawer-gap) - var(--keyboard-inset, 0px))",
    },
    "--drawer-viewport-height": {
      default: "100%",
      ':is([data-position="top"], [data-position="bottom"])[data-auto-size]': "auto",
    },
    "--osechi-input-fill": fieldOnASurface.fill,
    "--osechi-input-edge": fieldOnASurface.edge,
    "--osechi-input-grey-ground": fieldOnASurface.grey,
    backgroundColor: tokens["--osechi-color-overlay"],
    borderTopLeftRadius: {
      default: "var(--drawer-side-corner)",
      ':is([data-position="right"], [data-position="bottom"])': "var(--drawer-page-corner)",
    },
    borderTopRightRadius: {
      default: "var(--drawer-side-corner)",
      ':is([data-position="left"], [data-position="bottom"])': "var(--drawer-page-corner)",
    },
    borderBottomLeftRadius: {
      default: "var(--drawer-side-corner)",
      ':is([data-position="right"], [data-position="top"])': "var(--drawer-page-corner)",
    },
    borderBottomRightRadius: {
      default: "var(--drawer-side-corner)",
      ':is([data-position="left"], [data-position="top"])': "var(--drawer-page-corner)",
    },
    boxShadow: `var(--drawer-content-shadow, var(--mb-shadow, ${tokens["--osechi-shadow-md"]}))`,
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    top: { default: 0, '[data-position="bottom"]': "var(--drawer-rest, auto)" },
    right: { default: 0, '[data-position="left"]': "var(--drawer-rest, auto)" },
    bottom: {
      default: "var(--keyboard-inset, 0px)",
      '[data-position="top"]': "var(--drawer-rest, auto)",
    },
    left: { default: 0, '[data-position="right"]': "var(--drawer-rest, auto)" },
    height: {
      default: "auto",
      ':is([data-position="top"], [data-position="bottom"])':
        "var(--drawer-length, var(--drawer-size))",
    },
    width: {
      default: "auto",
      ':is([data-position="left"], [data-position="right"])':
        "var(--drawer-length, var(--drawer-size))",
    },
    margin: "var(--drawer-gap)",
    marginBottom: {
      default: "var(--drawer-gap)",
      '[data-position="top"]': "calc(var(--drawer-gap) + var(--keyboard-inset, 0px))",
    },
    maxHeight: "calc(100% - 2 * var(--drawer-gap) - var(--keyboard-inset, 0px))",
    maxWidth: "calc(100% - 2 * var(--drawer-gap))",
    opacity: {
      default: "var(--layer-in-opacity, 1)",
      "[data-starting-style]": "var(--layer-from-opacity, 1)",
      "[data-ending-style]": "var(--layer-out-opacity, 1)",
    },
    overflow: "visible",
    paddingTop: {
      default: "env(safe-area-inset-top)",
      '[data-position="bottom"]:not([data-full-screen])': 0,
    },
    paddingRight: {
      default: "env(safe-area-inset-right)",
      '[data-position="left"]:not([data-full-screen])': 0,
    },
    paddingBottom: {
      default: "env(safe-area-inset-bottom)",
      '[data-position="top"]:not([data-full-screen])': 0,
    },
    paddingLeft: {
      default: "env(safe-area-inset-left)",
      '[data-position="right"]:not([data-full-screen])': 0,
    },
    transform: {
      default: "var(--layer-in-transform, none)",
      "[data-starting-style]": "var(--layer-from-transform, none)",
      "[data-ending-style]": "var(--layer-out-transform, none)",
    },
    transformOrigin: {
      default: "var(--layer-in-transform-origin, center)",
      "[data-starting-style]": "var(--layer-from-transform-origin, center)",
      "[data-ending-style]": "var(--layer-out-transform-origin, center)",
    },
    transitionDelay: {
      default: "var(--layer-enter-delay, 0ms)",
      "[data-ending-style]": "var(--layer-exit-delay, 0ms)",
    },
    transitionDuration: {
      default: "var(--layer-enter-duration, 0ms)",
      "[data-ending-style]": "var(--layer-exit-duration, 0ms)",
    },
    transitionProperty: {
      default: "var(--layer-transition-property, opacity), translate, top, right, bottom, left",
      "[data-dragging]": "none",
    },
    transitionTimingFunction: "var(--layer-timing-function, ease)",
    translate: "var(--drawer-pull, none)",
    userSelect: { default: null, "[data-dragging]": "none" },
    zIndex: "var(--mb-z-index)",
    "::after": {
      borderRadius: "inherit",
      boxShadow: "inherit",
      clipPath: "inset(0)",
      content: '""',
      inset: 0,
      pointerEvents: "none",
      position: "absolute",
      zIndex: 1000,
    },
  },
  viewport: {
    "--scrollarea-scrollbar-z-index": { default: "initial", "[data-scroll-area]": 1001 },
    borderRadius: "inherit",
    display: "flex",
    flexDirection: "column",
    height: "var(--drawer-viewport-height)",
    maxHeight: "var(--drawer-most)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    overflow: { default: "auto", "[data-scroll-area]": "hidden" },
    overscrollBehavior: "contain",
  },
  handle: {
    backgroundColor: tokens["--osechi-color-separator"],
    borderRadius: "0.125rem",
    cursor: { default: "grab", "[data-dragging]": "grabbing" },
    height: {
      default: "2.25rem",
      ':is([data-position="top"], [data-position="bottom"])': "0.25rem",
    },
    width: {
      default: "0.25rem",
      ':is([data-position="top"], [data-position="bottom"])': "2.25rem",
    },
    margin: "auto",
    position: "absolute",
    top: {
      default: 0,
      '[data-position="top"]': "auto",
      '[data-position="bottom"][data-handle-position="inside"]': "0.5rem",
      '[data-position="bottom"][data-handle-position="outside"]': "-0.5rem",
    },
    right: {
      default: 0,
      '[data-position="right"]': "auto",
      '[data-position="left"][data-handle-position="inside"]': "0.5rem",
      '[data-position="left"][data-handle-position="outside"]': "-0.5rem",
    },
    bottom: {
      default: 0,
      '[data-position="bottom"]': "auto",
      '[data-position="top"][data-handle-position="inside"]': "0.5rem",
      '[data-position="top"][data-handle-position="outside"]': "-0.5rem",
    },
    left: {
      default: 0,
      '[data-position="left"]': "auto",
      '[data-position="right"][data-handle-position="inside"]': "0.5rem",
      '[data-position="right"][data-handle-position="outside"]': "-0.5rem",
    },
    touchAction: "none",
    zIndex: 1002,
    "::before": {
      content: '""',
      inset: "-1.25rem",
      position: "absolute",
    },
  },
});

export type DrawerContentProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The content's corners, over the `radius` of `Drawer.Root`. */
    radius?: VariableProp<typeof drawerContentVariables, "drawer-content-radius">;
    /** The content's shadow, over the `shadow` of `Drawer.Root`. */
    shadow?: VariableProp<
      typeof drawerContentVariables,
      "drawer-content-shadow",
      ScaleKey<"shadow"> | (string & {})
    >;
    /** Each value given here takes the place of the same one in the `transitionProps` of `Drawer.Root`, for the content alone. */
    transitionProps?: DrawerPartTransitionProps;
  }
>;

const defaults = defaultsOf<DrawerContentProps>(drawerContentVariables)({});

export function DrawerContent(rawProps: DrawerContentProps) {
  const props = withDefaults(defaults, rawProps);
  const drawer = useDrawer("Drawer.Content");
  const createContentMotion = drawer.createContentMotion(() => props.transitionProps);
  const { root, part } = drawer.behaviour.bind(
    createParts(drawerContentVariables, styles, props, {
      keep: ["children", "transitionProps"],
      variables: { "drawer-content-radius": "radius", "drawer-content-shadow": "shadow" },
      mod: () => [drawer.contentMod(), { dragging: drawer.swipe.dragging() }],
      keptStyle: () => ({ ...createContentMotion(), ...drawer.placement() }),
      attributesOf: {
        handle: () => ({
          "aria-hidden": "true",
          "data-position": drawer.edge(),
          "data-handle-position": drawer.handle(),
          "data-dragging": drawer.swipe.dragging() ? "" : undefined,
        }),
        viewport: () => {
          const area = drawer.scrollArea();
          return { "data-scroll-area": area === undefined ? undefined : "" };
        },
      },
      fallback: {
        "aria-labelledby": drawer.title.current,
        "aria-describedby": drawer.body.current,
      },
      carried: drawer.carried({ root: "content", handle: "handle", viewport: "viewport" }),
    }),
    {
      root: {
        slot: "content",
        ours: ["aria-labelledby", "aria-describedby"],
        own: {
          ref: [drawer.setContent, drawer.swipe.setContent],
        },
        props: () => ({
          get initialFocus() {
            return drawer.initialFocus();
          },
          finalFocus: drawer.returnFocus() ? "trigger" : "none",
          keepMounted: true,
        }),
      },
    },
  );
  const handle = part("handle");
  const body = children(() => drawer.mountsContent() && props.children);
  untrack(body);
  return (
    <div {...root}>
      <Show when={drawer.handle()}>
        <div {...handle} ref={drawer.swipe.setHandle} />
      </Show>
      <div {...part("viewport")} ref={drawer.setViewport} tabindex="-1">
        <ModalScrollArea component={drawer.scrollArea()} sizing={drawer.scrollAreaStyle()}>
          {body()}
        </ModalScrollArea>
      </div>
    </div>
  );
}

DrawerContent.classes = {
  root: stableClass("DrawerContent", "root"),
  handle: stableClass("DrawerContent", "handle"),
  viewport: stableClass("DrawerContent", "viewport"),
};
DrawerContent.extend = extend<DrawerContentProps>;
DrawerContent.withProps = withProps(DrawerContent);
