import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import { Overlay, type OverlayProps } from "#/src/Overlay.tsx";
import { isUnstyled } from "#/src/part-sources.ts";
import { createParts } from "#/src/parts.ts";
import { usePopover } from "#/src/popover-context.ts";
import { TransitionWithoutThemeDefaults } from "#/src/transition.tsx";

const styles = stylex.create({ root: {} });

function Shade(props: OverlayProps & { readonly fade: JSX.CSSProperties }): JSX.Element {
  const popover = usePopover("The overlay of Popover");
  const carried = popover.carried({ root: "overlay" });
  const { root } = createParts("PopoverOverlay", styles, props, {
    keep: ["children", "fade"],
    keptStyle: () => props.fade,
    carried,
    wraps: [],
  });
  return (
    <Overlay fixed {...root} unstyled={isUnstyled(props, carried)}>
      {props.children}
    </Overlay>
  );
}

export function PopoverOverlay(): JSX.Element {
  const popover = usePopover("The overlay of Popover");
  return (
    <TransitionWithoutThemeDefaults
      transition="fade"
      mounted={popover.look.withOverlay && popover.shown()}
      duration={popover.overlayTiming().duration}
      exitDuration={popover.overlayTiming().exitDuration}
    >
      {(fade) => (
        <OptionalPortal withinPortal={popover.look.withinPortal}>
          <Shade {...popover.look.overlayProps} fade={fade()} />
        </OptionalPortal>
      )}
    </TransitionWithoutThemeDefaults>
  );
}
