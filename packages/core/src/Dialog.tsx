import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createMemo, merge, Show } from "solid-js";
import { Affix, type AffixProps } from "#/src/Affix.tsx";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import { CloseButton, type CloseButtonProps } from "#/src/CloseButton.tsx";
import { dialogVariables } from "#/src/Dialog.variables.ts";
import { isNamedSize } from "#/src/named-size.ts";
import { Paper } from "#/src/Paper.tsx";
import type { paperVariables } from "#/src/Paper.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  givenUnder,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { ScaleKey, VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { isLabel, labelFromTheme } from "#/src/theme-entry.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { createTransition, type TransitionProps } from "#/src/transition.tsx";

const aheadOfItsOwnPosition = ":first-child";

const styles = stylex.create({
  root: {
    "--dialog-size": {
      default: "21.25rem",
      '[data-size="xs"]': "10rem",
      '[data-size="sm"]': "12.5rem",
      '[data-size="md"]': "21.25rem",
      '[data-size="lg"]': "25rem",
      '[data-size="xl"]': "31.25rem",
    },
    maxWidth: `calc(100vw - 2 * ${tokens["--osechi-spacing-xl"]})`,
    minHeight: "3.125rem",
    padding: tokens["--osechi-spacing-md"],
    position: "relative",
    width: "var(--dialog-size)",
  },
  closeButton: {
    insetInlineEnd: `calc(${tokens["--osechi-spacing-md"]} / 2)`,
    position: { default: null, [aheadOfItsOwnPosition]: "absolute" },
    top: `calc(${tokens["--osechi-spacing-md"]} / 2)`,
  },
});

type DialogSize = "xs" | "sm" | "md" | "lg" | "xl" | number | (string & {});

export type DialogProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Whether the dialog is shown. The app holds it, and the dialog never closes by itself. */
    opened: boolean;
    /** Keeps the dialog in the document while it is not shown, with `display: none`. */
    keepMounted?: boolean;
    /** The width: `xs` to `xl`, `md` when unset, a number of pixels or any CSS length. It never passes the width of the screen. */
    size?: VariableProp<typeof dialogVariables, "dialog-size", DialogSize>;
    /** Shows a close button in the corner. */
    withCloseButton?: boolean;
    /** The props of the `CloseButton`, which is named `Close` unless its `aria-label` names it. */
    closeButtonProps?: CloseButtonProps;
    /** Called when the user presses the close button, after the `onClick` in `closeButtonProps`. */
    onClose?: () => void;
    /** How the dialog enters and leaves, `pop-top-right` over 200 milliseconds unless given. An object replaces both: without a `transition` it fades, and without a `duration` it takes 250 milliseconds. */
    transitionProps?: Partial<Omit<TransitionProps, "mounted" | "children" | "keepMounted">>;
    /** Where the dialog is, as on `Affix`: `{ bottom: 30, right: 30 }` unless given. Give one side of each axis: two opposite sides stretch the layer around the dialog, which then takes the presses beside it. */
    position?: AffixProps["position"];
    /** Adds the part of the screen that a notch or a home indicator covers to the distance from each side, as on `Affix`. */
    withSafeArea?: boolean;
    /** The `z-index` of the dialog, 200 unless given. */
    zIndex?: AffixProps["zIndex"];
    /** Renders the dialog in a `Portal`, `true` unless given. `false` renders it where it is written, also on the server. */
    withinPortal?: boolean;
    /** The props of the `Portal`, used only with `withinPortal`. */
    portalProps?: AffixProps["portalProps"];
    /** A key of the `shadow` scale or any CSS `box-shadow`, `md` unless given. */
    shadow?: VariableProp<
      typeof paperVariables,
      "paper-shadow",
      ScaleKey<"shadow"> | (string & {})
    >;
    /** The theme's `defaultRadius` unless given, and the `3xl` radius up to 2rem when the theme has none. */
    radius?: VariableProp<typeof paperVariables, "paper-radius">;
    /** Draws a border of one pixel around the dialog, on unless `false`. */
    withBorder?: boolean;
    /** Give the dialog a `role`, such as `dialog`, and an `aria-label` when its content does not say what it is. It lies under the close button, so leave room for that in the first line. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<DialogProps>(dialogVariables)({ shadow: "md", withBorder: true });

const defaultPosition = { bottom: 30, right: 30 } as const satisfies DialogProps["position"];

const defaultTransition = {
  transition: "pop-top-right",
  duration: 200,
} as const satisfies DialogProps["transitionProps"];

export function Dialog(rawProps: DialogProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const transition = createTransition(
    merge(() => props.transitionProps ?? defaultTransition, {
      get mounted() {
        return Boolean(props.opened);
      },
      get keepMounted() {
        return props.keepMounted;
      },
    }),
  );
  const closeButtonProps = createMemo(
    () => (transition.isMounted() && props.withCloseButton ? props.closeButtonProps : undefined),
    { lazy: true },
  );
  const { root, part } = createParts(dialogVariables, styles, props, {
    keep: [
      "children",
      "opened",
      "keepMounted",
      "withCloseButton",
      "closeButtonProps",
      "onClose",
      "transitionProps",
      "position",
      "withSafeArea",
      "zIndex",
      "withinPortal",
      "portalProps",
    ],
    variables: { "dialog-size": () => (isNamedSize(props.size) ? undefined : props.size) },
    mod: () => sizeMod(props.size),
    wraps: [],
    drawnByComponents: ["closeButton"],
    hiddenByStyle: transition.isExited,
    winningStyle: transition.style,
    attributesOf: {
      closeButton: () => ({
        "aria-label":
          [
            givenUnder(closeButtonProps(), "aria-label"),
            labelFromTheme(theme(), "CloseButton"),
          ].find(isLabel) ?? "Close",
      }),
    },
  });
  return (
    <Show when={transition.isMounted()}>
      <Affix
        position={props.position ?? defaultPosition}
        withSafeArea={props.withSafeArea}
        zIndex={props.zIndex}
        withinPortal={props.withinPortal}
        portalProps={props.portalProps}
        unstyled={props.unstyled}
      >
        <Paper {...root}>
          <Show when={props.withCloseButton}>
            <CloseButton
              unstyled={props.unstyled}
              {...part("closeButton", () => closeButtonProps())}
              onClick={(event) => {
                callHandler(closeButtonProps()?.onClick, event);
                props.onClose?.();
              }}
            />
          </Show>
          {props.children}
        </Paper>
      </Affix>
    </Show>
  );
}

Dialog.classes = {
  root: stableClass("Dialog", "root"),
  closeButton: stableClass("Dialog", "closeButton"),
};
Dialog.extend = extend<DialogProps>;
Dialog.withProps = withProps(Dialog);
