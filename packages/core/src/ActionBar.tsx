import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createEffect, merge } from "solid-js";
import { ActionBarContext, type ActionBarPart } from "#/src/action-bar-context.ts";
import { ActionBarPlace } from "#/src/action-bar-place.tsx";
import { ActionBarCloseButton } from "#/src/ActionBarCloseButton.tsx";
import { ActionBarDivider } from "#/src/ActionBarDivider.tsx";
import type { AffixProps } from "#/src/Affix.tsx";
import { hearUnansweredEscape } from "#/src/hear-unanswered-escape.ts";
import { Paper, type PaperProps } from "#/src/Paper.tsx";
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
import { createTransition, type TransitionProps } from "#/src/transition.tsx";

const styles = stylex.create({
  root: {
    alignItems: "center",
    boxShadow: {
      default: null,
      "[data-action-bar]": `var(--paper-shadow, ${tokens["--osechi-shadow-md"]})`,
    },
    display: { default: null, "[data-action-bar]": "flex" },
    flexWrap: "wrap",
    gap: tokens["--osechi-spacing-sm"],
    justifyContent: "center",
    marginInline: "auto",
    maxWidth: `calc(100vw - 2 * ${tokens["--osechi-spacing-sm"]})`,
    paddingBlock: tokens["--osechi-spacing-xs"],
    paddingInline: tokens["--osechi-spacing-sm"],
    width: "fit-content",
  },
});

type SetByTheActionBar =
  | "children"
  | "portalProps"
  | "position"
  | "unstyled"
  | "withinPortal"
  | "zIndex";

export type ActionBarProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Whether the bar is shown. */
    opened: boolean;
    /** Called when `ActionBar.CloseButton` is pressed, and when Escape is with `closeOnEscape`. A change the app makes to `opened` does not call it. */
    onClose?: () => void;
    /** The distance of the bar from each side of the viewport, as on `Affix`: `{ bottom: 30, left: 0, right: 0 }` unless given, the middle of the bottom edge. For a bar at one side, name that side alone. */
    position?: AffixProps["position"];
    /** The `z-index` of the bar, 200 unless given. */
    zIndex?: AffixProps["zIndex"];
    /** Renders the bar in a `Portal`, `true` unless given. `false` renders it where it is written, also on the server. */
    withinPortal?: boolean;
    /** The props of that `Portal`. */
    portalProps?: AffixProps["portalProps"];
    /** The other props of the `Affix` that places the bar. It lets presses beside the bar through to the page, and its `withSafeArea` is on unless given, so the bar stays clear of the home indicator of a phone. */
    affixProps?: Omit<AffixProps, SetByTheActionBar>;
    /** How the bar enters and leaves, with `pop` over 200 milliseconds unless given. An object without a `transition` fades, and one without a `duration` takes 250 milliseconds. */
    transitionProps?: Partial<Omit<TransitionProps, "children" | "keepMounted" | "mounted">>;
    /** A key of the `shadow` scale or any CSS `box-shadow`, `md` unless given. */
    shadow?: PaperProps["shadow"];
    /** The theme's `defaultRadius` unless given, and the `3xl` radius up to 2rem when the theme has none. */
    radius?: PaperProps["radius"];
    /** Draws a border of one pixel around the bar. */
    withBorder?: boolean;
    /** Off unless `true`: Escape calls `onClose`, wherever the focus is. An Escape pressed in a dialog, in a dropdown or under `data-osechi-stop-propagation="true"` does not, nor does one that a handler prevented or that something else answered, such as an open `Select`. */
    closeOnEscape?: boolean;
    /** What a screen reader says each time the bar opens, and when this changes while it is open. It is not seen. Give it while the bar is closed too: a screen reader hears the text only in a status that is already on the page. */
    announcement?: JSX.Element;
    /** Keeps the closed bar in the document with `display: none`, so what it holds keeps its state. */
    keepMounted?: boolean;
    /** The actions, which go on in another row where the window is too narrow for one. Give the bar an `aria-label` that says what they act on. */
    children: JSX.Element;
  },
  ActionBarPart
>;

const defaults = defaultsOf<ActionBarProps>("ActionBar")({
  closeOnEscape: false,
  keepMounted: false,
  withinPortal: true,
});

const defaultTransition = {
  transition: "pop",
  duration: 200,
} as const satisfies ActionBarProps["transitionProps"];

export function ActionBar(rawProps: ActionBarProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const transition = createTransition(
    merge(() => props.transitionProps ?? defaultTransition, {
      get mounted() {
        return props.opened;
      },
      get keepMounted() {
        return props.keepMounted;
      },
    }),
  );
  const context = {
    close: () => props.onClose?.(),
    carried: carrierOf<ActionBarPart>("ActionBar", props, useTheme(), { passesUnstyled: true }),
  };
  createEffect(
    () => props.opened && props.closeOnEscape,
    (hears) => (hears ? hearUnansweredEscape(context.close) : undefined),
  );
  const { root } = createParts("ActionBar", styles, props, {
    keep: [
      "affixProps",
      "announcement",
      "children",
      "closeOnEscape",
      "keepMounted",
      "onClose",
      "opened",
      "portalProps",
      "position",
      "transitionProps",
      "withinPortal",
      "zIndex",
    ],
    own: { role: "group" },
    mod: () => ({ actionBar: true }),
    keptStyle: () => ({ "pointer-events": "auto" }),
    hiddenByStyle: transition.isExited,
    winningStyle: transition.style,
    wraps: [],
  });
  return (
    <ActionBarPlace bar={props} isShown={transition.isMounted()}>
      <Paper {...root}>
        <ActionBarContext value={context}>{props.children}</ActionBarContext>
      </Paper>
    </ActionBarPlace>
  );
}

ActionBar.Divider = ActionBarDivider;
ActionBar.CloseButton = ActionBarCloseButton;
ActionBar.classes = {
  root: stableClass("ActionBar", "root"),
  divider: stableClass("ActionBar", "divider"),
  closeButton: stableClass("ActionBar", "closeButton"),
};
ActionBar.extend = extend<ActionBarProps>;
ActionBar.withProps = withProps(ActionBar);
