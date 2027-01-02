import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createMemo, createUniqueId, Show } from "solid-js";
import { appShellVariables } from "#/src/AppShell.variables.ts";
import {
  type AppShellCarriedPart,
  AppShellContext,
  type AppShellContextValue,
} from "#/src/app-shell-context.ts";
import {
  type AppShellBar,
  type AppShellSide,
  placesOf,
  widthsUsed,
} from "#/src/app-shell-places.ts";
import type { AppShellSectionName } from "#/src/app-shell-sections.ts";
import { appShellShape } from "#/src/app-shell-shape.stylex.ts";
import { AppShellAside } from "#/src/AppShellAside.tsx";
import { AppShellFooter } from "#/src/AppShellFooter.tsx";
import { AppShellHeader } from "#/src/AppShellHeader.tsx";
import { AppShellMain } from "#/src/AppShellMain.tsx";
import { AppShellNavbar } from "#/src/AppShellNavbar.tsx";
import { AppShellSection } from "#/src/AppShellSection.tsx";
import { type AppShellResizeController, boardOf } from "#/src/create-app-shell-resize.ts";
import { createQuiet } from "#/src/create-quiet.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { LibraryStyle } from "#/src/library-style.tsx";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { createQueryContainer } from "#/src/query-container.ts";
import { remOf } from "#/src/scale.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const horizontal = '[data-orientation="horizontal"]';
const mouse = "@media (hover: hover)";
const touch = "@media (pointer: coarse)";
const primary = "var(--osechi-color-primary-6)";
const handleSize = "var(--app-shell-resize-handle-size)";
const lineWidth = "0.125rem";
const besideTheLine = `calc((${handleSize} - ${lineWidth}) / 2)`;
const barWidth = "0.25rem";
const barLength = "1.5rem";
const overTheEdge = `calc(${handleSize} / -2)`;
const beyondTheHandle = `min(0px, calc((${handleSize} - ${targetSize.minimum}) / 2))`;
const inPage = '[data-mode="static"]';
const alt = '[data-layout="alt"]';
const focusInABar = ":has(> :is(header, footer):focus-within)";
const focusInASide = ":has(> :is(nav, aside):focus-within)";

const styles = stylex.create({
  root: {
    "--app-shell-aside-display": "flex",
    "--app-shell-aside-handle": "block",
    "--app-shell-aside-height": {
      default: appShellShape.betweenBars,
      [alt]: { default: "100dvh", [inPage]: "100%" },
      [inPage]: "100%",
    },
    "--app-shell-aside-layer": appShellShape.overTheBars,
    "--app-shell-aside-offset": "0rem",
    "--app-shell-aside-position": "fixed",
    "--app-shell-aside-transform": "none",
    "--app-shell-aside-visibility": "inherit",
    "--app-shell-aside-width": "auto",
    "--app-shell-bar-position": { default: "absolute", [inPage]: "sticky" },
    "--app-shell-bar-top": {
      default: "0",
      [inPage]: `calc(50% - ${barLength} / 2 + (var(--app-shell-header-offset) - var(--app-shell-footer-space)) / 2)`,
      [alt]: { default: "0", [inPage]: `calc(50% - ${barLength} / 2)` },
    },
    "--app-shell-covered": "env(safe-area-inset-bottom, 0px)",
    "--app-shell-footer-height": "auto",
    "--app-shell-footer-offset": "0rem",
    "--app-shell-footer-space": {
      default: "var(--app-shell-footer-offset)",
      "[data-offset-footer]": "calc(var(--app-shell-footer-offset) + var(--app-shell-covered))",
    },
    "--app-shell-footer-transform": "none",
    "--app-shell-footer-visibility": "inherit",
    "--app-shell-header-height": "auto",
    "--app-shell-header-offset": "0rem",
    "--app-shell-header-transform": "none",
    "--app-shell-header-visibility": "inherit",
    "--app-shell-navbar-display": "flex",
    "--app-shell-navbar-handle": "block",
    "--app-shell-navbar-height": {
      default: appShellShape.betweenBars,
      [alt]: { default: "100dvh", [inPage]: "100%" },
      [inPage]: "100%",
    },
    "--app-shell-navbar-layer": appShellShape.overTheBars,
    "--app-shell-navbar-offset": "0rem",
    "--app-shell-navbar-position": "fixed",
    "--app-shell-navbar-transform": "none",
    "--app-shell-navbar-visibility": "inherit",
    "--app-shell-navbar-width": "auto",
    "--app-shell-padding": "0rem",
    "--app-shell-resize-handle-size": "0.375rem",
    "--app-shell-toward-start": {
      default: "-1",
      [`:where(${writingDirection.rightToLeft})`]: "1",
    },
    "--app-shell-transition-duration": "200ms",
    "--app-shell-transition-timing-function": "ease",
    "--app-shell-z-index": "100",
    display: { default: null, [inPage]: "grid" },
    gridTemplateColumns: {
      default: null,
      [inPage]: "var(--app-shell-navbar-offset) minmax(0, 1fr) var(--app-shell-aside-offset)",
    },
    gridTemplateRows: { default: null, [inPage]: "auto 1fr auto" },
    height: { default: null, [inPage]: "100%" },
    overflow: { default: null, [inPage]: "auto" },
    position: { default: null, [inPage]: "relative" },
    scrollPaddingBlockEnd: {
      default: null,
      [inPage]: {
        default: "var(--app-shell-footer-space)",
        [focusInABar]: 0,
        [alt]: { default: "var(--app-shell-footer-space)", [focusInABar]: 0, [focusInASide]: 0 },
      },
    },
    scrollPaddingBlockStart: {
      default: null,
      [inPage]: {
        default: "var(--app-shell-header-offset)",
        [focusInABar]: 0,
        [alt]: { default: "var(--app-shell-header-offset)", [focusInABar]: 0, [focusInASide]: 0 },
      },
    },
  },
  resizeHandle: {
    WebkitTapHighlightColor: "transparent",
    cursor: { default: "col-resize", [horizontal]: "row-resize" },
    display: {
      default: "block",
      '[data-section="aside"]': "var(--app-shell-aside-handle)",
      '[data-section="navbar"]': "var(--app-shell-navbar-handle)",
    },
    height: { default: null, [horizontal]: handleSize },
    insetBlockEnd: { default: 0, [horizontal]: "auto", '[data-section="header"]': overTheEdge },
    insetBlockStart: { default: 0, [horizontal]: "auto", '[data-section="footer"]': overTheEdge },
    insetInlineEnd: { default: "auto", [horizontal]: 0, '[data-section="navbar"]': overTheEdge },
    insetInlineStart: { default: "auto", [horizontal]: 0, '[data-section="aside"]': overTheEdge },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    position: "absolute",
    touchAction: "none",
    width: { default: handleSize, [horizontal]: "auto" },
    zIndex: 1,
    "::before": {
      backgroundClip: "content-box",
      backgroundColor: {
        default: "transparent",
        ":hover": {
          default: null,
          [mouse]: { default: primary, [appShellShape.forcedColors]: "Highlight" },
        },
        ":is([data-active], :focus-visible)": {
          default: primary,
          [appShellShape.forcedColors]: "Highlight",
        },
      },
      content: '""',
      insetBlock: { default: 0, [touch]: { default: 0, [horizontal]: beyondTheHandle } },
      insetInline: { default: 0, [touch]: { default: beyondTheHandle, [horizontal]: 0 } },
      paddingBlock: {
        default: 0,
        [horizontal]: besideTheLine,
        [touch]: { default: 0, [horizontal]: `calc(${besideTheLine} - ${beyondTheHandle})` },
      },
      paddingInline: {
        default: besideTheLine,
        [horizontal]: 0,
        [touch]: { default: `calc(${besideTheLine} - ${beyondTheHandle})`, [horizontal]: 0 },
      },
      position: "absolute",
      transitionDuration: tokens["--osechi-duration-fast"],
      transitionProperty: { default: "background-color", [appShellShape.reducedMotion]: "none" },
      transitionTimingFunction: tokens["--osechi-ease-out"],
    },
    "::after": {
      backgroundColor: {
        default: tokens["--osechi-color-muted"],
        [appShellShape.forcedColors]: "CanvasText",
        ":hover": {
          default: null,
          [mouse]: { default: primary, [appShellShape.forcedColors]: "Highlight" },
        },
        ":is([data-active], :focus-visible)": {
          default: primary,
          [appShellShape.forcedColors]: "Highlight",
        },
      },
      borderRadius: barWidth,
      content: '""',
      height: { default: barLength, [horizontal]: barWidth },
      display: "block",
      insetBlockEnd: 0,
      insetBlockStart: { default: "var(--app-shell-bar-top)", [horizontal]: 0 },
      insetInline: 0,
      margin: "auto",
      position: { default: "var(--app-shell-bar-position)", [horizontal]: "absolute" },
      transitionDuration: tokens["--osechi-duration-fast"],
      transitionProperty: { default: "background-color", [appShellShape.reducedMotion]: "none" },
      transitionTimingFunction: tokens["--osechi-ease-out"],
      width: { default: barWidth, [horizontal]: barLength },
    },
  },
});

export type AppShellProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The space around the content of `AppShell.Main`: a key of the `spacing` scale, a number of pixels or any CSS length, for every width or for each breakpoint. None unless given. */
    padding?: VariableProp<typeof appShellVariables, "app-shell-padding">;
    /** Draws a line of one pixel between each section and the content, `true` unless given. */
    withBorder?: boolean;
    /** The place of `AppShell.Header`. Give it whenever the header is there. */
    header?: AppShellBar;
    /** The place of `AppShell.Navbar`. Give it whenever the navbar is there. */
    navbar?: AppShellSide;
    /** The place of `AppShell.Aside`. Give it whenever the aside is there. */
    aside?: AppShellSide;
    /** The place of `AppShell.Footer`. Give it whenever the footer is there. The part of the screen that a home indicator covers is added to its height. */
    footer?: AppShellBar;
    /** `alt` gives the navbar and the aside the whole height, with the header and the footer between them. */
    layout?: "default" | "alt";
    /** `fixed` keeps the sections in place while the page scrolls. `static` lays them out in a grid as high as the element around the `AppShell`, which scrolls inside itself; give that element a height. */
    mode?: "fixed" | "static";
    /** Milliseconds for a section to come and go, 200 unless given. Under `prefers-reduced-motion: reduce` it does so at once. */
    transitionDuration?: number;
    transitionTimingFunction?: JSX.CSSProperties["transition-timing-function"];
    /** The `z-index` of the header and the footer, 100 unless given. The navbar and the aside are one above it, or one below it beside the content with `mode="static"` and `layout="default"`, where they scroll under the header and the footer. With `mode="static"` a number below 1 counts as 1. */
    zIndex?: VariableProp<typeof appShellVariables, "app-shell-z-index", number | string>;
    /** Leaves out every section but `AppShell.Main`, and the room for them, at once. */
    disabled?: boolean;
    /** What `createAppShellResize` returned. Lets the user resize the sections named in its options. */
    resize?: AppShellResizeController;
    children?: JSX.Element;
  },
  AppShellCarriedPart
>;

const defaults = defaultsOf<AppShellProps>(appShellVariables)({
  layout: "default",
  mode: "fixed",
  transitionDuration: 200,
  withBorder: true,
});

const followsTheLayout = () => undefined;

const nothing = {
  visibility: undefined,
  transform: undefined,
  height: undefined,
  offset: undefined,
};
const awayAtStart = "translateX(calc(100% * var(--app-shell-toward-start)))";
const awayAtEnd = "translateX(calc(-100% * var(--app-shell-toward-start)))";

const rootVariables = rootVariablesOf(appShellVariables, defaults, {
  variables: {
    "app-shell-aside-display": followsTheLayout,
    "app-shell-aside-handle": followsTheLayout,
    "app-shell-aside-height": followsTheLayout,
    "app-shell-aside-layer": followsTheLayout,
    "app-shell-aside-offset": followsTheLayout,
    "app-shell-aside-position": followsTheLayout,
    "app-shell-aside-transform": followsTheLayout,
    "app-shell-aside-visibility": followsTheLayout,
    "app-shell-aside-width": followsTheLayout,
    "app-shell-footer-height": followsTheLayout,
    "app-shell-footer-offset": followsTheLayout,
    "app-shell-footer-transform": followsTheLayout,
    "app-shell-footer-visibility": followsTheLayout,
    "app-shell-header-height": followsTheLayout,
    "app-shell-header-offset": followsTheLayout,
    "app-shell-header-transform": followsTheLayout,
    "app-shell-header-visibility": followsTheLayout,
    "app-shell-navbar-display": followsTheLayout,
    "app-shell-navbar-handle": followsTheLayout,
    "app-shell-navbar-height": followsTheLayout,
    "app-shell-navbar-layer": followsTheLayout,
    "app-shell-navbar-offset": followsTheLayout,
    "app-shell-navbar-position": followsTheLayout,
    "app-shell-navbar-transform": followsTheLayout,
    "app-shell-navbar-visibility": followsTheLayout,
    "app-shell-navbar-width": followsTheLayout,
    "app-shell-padding": "padding",
    "app-shell-transition-duration": ({ transitionDuration }) => `${transitionDuration}ms`,
    "app-shell-transition-timing-function": "transitionTimingFunction",
    "app-shell-z-index": "zIndex",
  },
});

export function AppShell(rawProps: AppShellProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const board = () => (props.resize === undefined ? undefined : boardOf(props.resize));
  const placing = () => ({ mode: props.mode, layout: props.layout });
  const container = createQueryContainer(createUniqueId(), () =>
    widthsUsed(
      theme(),
      [props.padding, props.header?.height, props.footer?.height],
      [props.navbar, props.aside],
    ),
  );

  const resizedOr = <Size,>(section: AppShellSectionName, room: string, given: Size) => {
    const size = board()?.shown(section);
    return size === undefined ? given : `min(${remOf(size)}, ${room})`;
  };
  const side = (section: "navbar" | "aside", away: string) => {
    const given = props[section];
    if (given === undefined) return undefined;
    const width = resizedOr<AppShellSide["width"]>(section, "100vw", given.width);
    const places = placesOf({ ...given, width }, away, placing(), theme());
    return props.disabled ? { ...places, offset: undefined } : places;
  };
  const hasRoom = (bar: AppShellBar) =>
    !props.disabled && (props.mode === "static" || (!bar.collapsed && bar.offset !== false));
  const bar = (section: "header" | "footer", away: string) => {
    const given = props[section];
    if (given === undefined) return nothing;
    const height = resizedOr<AppShellBar["height"]>(section, "100dvh", given.height);
    return {
      height,
      offset: hasRoom(given) ? height : undefined,
      transform: given.collapsed ? away : undefined,
      visibility: given.collapsed ? "hidden" : undefined,
    };
  };
  const navbar = createMemo(() => side("navbar", awayAtStart));
  const aside = createMemo(() => side("aside", awayAtEnd));
  const header = createMemo(() => bar("header", "translateY(-100%)"));
  const footer = createMemo(() => bar("footer", "translateY(100%)"));
  const isDragging = () => board()?.isDragging() === true;
  const quiet = createQuiet(
    () => [props.disabled, board()?.dragsEnded(), JSON.stringify(props.resize?.sizes())].join(" "),
    () => props.transitionDuration,
  );
  const isStill = () => quiet() || isDragging();

  const { root, part } = createParts(appShellVariables, styles, props, {
    keep: [
      "aside",
      "children",
      "disabled",
      "footer",
      "header",
      "layout",
      "mode",
      "navbar",
      "resize",
      "transitionDuration",
      "withBorder",
    ],
    queries: container.queries,
    report: container.report,
    variables: {
      ...rootVariables.variables,
      "app-shell-aside-display": () => aside()?.display,
      "app-shell-aside-handle": () => aside()?.handle,
      "app-shell-aside-height": () => aside()?.height,
      "app-shell-aside-layer": () => aside()?.layer,
      "app-shell-aside-offset": () => aside()?.offset,
      "app-shell-aside-position": () => aside()?.position,
      "app-shell-aside-transform": () => aside()?.transform,
      "app-shell-aside-visibility": () => aside()?.visibility,
      "app-shell-aside-width": () => aside()?.width,
      "app-shell-footer-height": () => footer().height,
      "app-shell-footer-offset": () => footer().offset,
      "app-shell-footer-transform": () => footer().transform,
      "app-shell-footer-visibility": () => footer().visibility,
      "app-shell-header-height": () => header().height,
      "app-shell-header-offset": () => header().offset,
      "app-shell-header-transform": () => header().transform,
      "app-shell-header-visibility": () => header().visibility,
      "app-shell-navbar-display": () => navbar()?.display,
      "app-shell-navbar-handle": () => navbar()?.handle,
      "app-shell-navbar-height": () => navbar()?.height,
      "app-shell-navbar-layer": () => navbar()?.layer,
      "app-shell-navbar-offset": () => navbar()?.offset,
      "app-shell-navbar-position": () => navbar()?.position,
      "app-shell-navbar-transform": () => navbar()?.transform,
      "app-shell-navbar-visibility": () => navbar()?.visibility,
      "app-shell-navbar-width": () => navbar()?.width,
      "app-shell-transition-duration": (given) =>
        isStill() ? "0ms" : rootVariables.variables["app-shell-transition-duration"](given),
    },
    mod: () => ({
      ...placing(),
      disabled: props.disabled,
      offsetFooter: props.footer !== undefined && hasRoom(props.footer),
      resizing: isStill(),
    }),
  });
  const shell: AppShellContextValue = {
    carried: carrierOf("AppShell", props, theme, { passesUnstyled: true }),
    disabled: () => props.disabled === true,
    placing,
    look: (withBorder) => ({ ...placing(), withBorder: withBorder ?? props.withBorder }),
    board,
    part,
  };
  return (
    <>
      <Show when={container.rules()}>
        {(rules) => <LibraryStyle of="app-shell" css={rules()} />}
      </Show>
      <div {...root}>
        <AppShellContext value={shell}>{props.children}</AppShellContext>
      </div>
    </>
  );
}

AppShell.Header = AppShellHeader;
AppShell.Navbar = AppShellNavbar;
AppShell.Main = AppShellMain;
AppShell.Aside = AppShellAside;
AppShell.Footer = AppShellFooter;
AppShell.Section = AppShellSection;

AppShell.classes = {
  root: stableClass("AppShell", "root"),
  navbar: stableClass("AppShell", "navbar"),
  header: stableClass("AppShell", "header"),
  main: stableClass("AppShell", "main"),
  aside: stableClass("AppShell", "aside"),
  footer: stableClass("AppShell", "footer"),
  section: stableClass("AppShell", "section"),
  resizeHandle: stableClass("AppShell", "resizeHandle"),
};
AppShell.varsResolver = varsResolverOf(appShellVariables, defaults, rootVariables);
AppShell.extend = extend<AppShellProps>;
AppShell.withProps = withProps(AppShell);
