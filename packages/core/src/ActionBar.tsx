import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createEffect, merge } from "solid-js";
import { ActionBarContext, type ActionBarPart } from "#/src/action-bar-context.ts";
import { ActionBarPlace } from "#/src/action-bar-place.tsx";
import { ActionBarCloseButton } from "#/src/ActionBarCloseButton.tsx";
import { ActionBarDivider } from "#/src/ActionBarDivider.tsx";
import type { AffixProps } from "#/src/Affix.tsx";
import { hearEscapeOutsideLayers } from "#/src/hear-escape-outside-layers.ts";
import { Paper } from "#/src/Paper.tsx";
import type { paperVariables } from "#/src/Paper.variables.ts";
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
import type { ScaleKey, VariableProp } from "#/src/style-props.ts";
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
    /** Whether the bar is shown. `onClose` only asks for a close, and the bar stays until this is `false`. */
    opened: boolean;
    /** Called when a press on `ActionBar.CloseButton`, or Escape with `closeOnEscape`, asks to close the bar. A change the app makes to `opened` does not call it. */
    onClose?: () => void;
    /** Where the bar is, as on `Affix`: `{ bottom: 30, left: 0, right: 0 }` unless given, the middle of the bottom edge. For one side, leave the other out. */
    position?: AffixProps["position"];
    /** The `z-index` of the bar, 200 unless given. */
    zIndex?: AffixProps["zIndex"];
    /** Renders the bar in a `Portal`, `true` unless given. `false` renders it where it is written, also on the server. */
    withinPortal?: boolean;
    /** The props of the `Portal`, used only with `withinPortal`. */
    portalProps?: AffixProps["portalProps"];
    /** The other props of the `Affix` that places the bar. It lets presses beside the bar through to the page, and its `withSafeArea` is on unless given here or in the theme's `Affix`, so the bar stays clear of the home indicator of a phone. */
    affixProps?: Omit<AffixProps, SetByTheActionBar>;
    /** How the bar enters and leaves, with `pop` over 200 milliseconds unless given. An object without a `transition` fades, and one without a `duration` takes 250 milliseconds. */
    transitionProps?: Partial<Omit<TransitionProps, "children" | "keepMounted" | "mounted">>;
    /** A key of the `shadow` scale or any CSS `box-shadow`, `md` unless given. */
    shadow?: VariableProp<
      typeof paperVariables,
      "paper-shadow",
      ScaleKey<"shadow"> | (string & {})
    >;
    /** The theme's `defaultRadius` unless given, and the `3xl` radius up to 2rem when the theme has none. */
    radius?: VariableProp<typeof paperVariables, "paper-radius">;
    /** Draws a border of one pixel around the bar. */
    withBorder?: boolean;
    /** Off unless `true`: Escape calls `onClose`, wherever the focus is, but in a dialog, a dropdown, a field whose options are open, the field of an `Editable`, a `Tree` node that is being moved or an element with `data-osechi-stop-propagation="true"`. An element keeps its Escape by that attribute, not by preventing the key. The press also closes a shown `Tooltip`. */
    closeOnEscape?: boolean;
    /** What a screen reader says when the bar opens, and when this changes while it is open. Give it while the bar is closed too, so its status is on the page before the text. */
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
    (hears) => (hears ? hearEscapeOutsideLayers(context.close) : undefined),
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
