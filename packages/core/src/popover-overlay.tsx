import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { untrack, useContext } from "solid-js";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import { Overlay, type OverlayProps } from "#/src/Overlay.tsx";
import { isUnstyled } from "#/src/part-sources.ts";
import { createParts } from "#/src/parts.ts";
import { ModalContext } from "#/src/modal-context.ts";
import { usePopover } from "#/src/popover-context.ts";
import { TransitionWithoutThemeDefaults } from "#/src/transition.tsx";

const styles = stylex.create({
  root: {
    borderWidth: 0,
    height: "100%",
    margin: 0,
    padding: 0,
    width: "100%",
  },
});

function showAgain(element: HTMLElement | undefined): void {
  if (element?.matches(":popover-open") !== true) return;
  const focused = document.activeElement;
  element.hidePopover();
  element.showPopover();
  if (focused instanceof HTMLElement && focused !== document.activeElement) {
    focused.focus({ preventScroll: true });
  }
}

function showInTheTopLayer(overlay: HTMLElement, dropdown: () => HTMLElement | undefined): void {
  overlay.popover = "manual";
  queueMicrotask(() => {
    if (!overlay.isConnected) return;
    overlay.showPopover();
    showAgain(dropdown());
  });
}

type ShadeProps = OverlayProps & {
  readonly fade: JSX.CSSProperties;
  readonly raised: boolean;
};

function Shade(props: ShadeProps): JSX.Element {
  const popover = usePopover("The overlay of Popover");
  const carried = popover.carried({ root: "overlay" });
  const { root } = createParts("PopoverOverlay", styles, props, {
    keep: ["children", "fade", "raised"],
    keptStyle: () => props.fade,
    carried,
    wraps: [],
  });
  const raise = (overlay: HTMLElement) => {
    if (untrack(() => props.raised))
      showInTheTopLayer(overlay, () => untrack(popover.floating.dropdown));
  };
  const ref = untrack(() => [root.ref, raise]);
  return (
    <Overlay fixed {...root} ref={ref} unstyled={isUnstyled(props, carried)}>
      {props.children}
    </Overlay>
  );
}

export function PopoverOverlay(): JSX.Element {
  const popover = usePopover("The overlay of Popover");
  const isInAModal = useContext(ModalContext) !== null;
  return (
    <TransitionWithoutThemeDefaults
      transition="fade"
      mounted={popover.look.withOverlay && popover.shown()}
      duration={popover.overlayTiming().duration}
      exitDuration={popover.overlayTiming().exitDuration}
    >
      {(fade) => (
        <OptionalPortal withinPortal={popover.look.withinPortal && !isInAModal}>
          <Shade {...popover.look.overlayProps} fade={fade()} raised={isInAModal} />
        </OptionalPortal>
      )}
    </TransitionWithoutThemeDefaults>
  );
}
