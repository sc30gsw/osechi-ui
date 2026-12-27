import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import {
  type DrawerPart,
  drawerParts,
  drawerRootDefaults,
  type DrawerRootOwnProps,
} from "#/src/drawer-base.ts";
import { DrawerBody } from "#/src/DrawerBody.tsx";
import { DrawerCloseButton, type DrawerCloseButtonProps } from "#/src/DrawerCloseButton.tsx";
import { LabelledHeader } from "#/src/labelled-header.tsx";
import { DrawerContent } from "#/src/DrawerContent.tsx";
import { DrawerFooter } from "#/src/DrawerFooter.tsx";
import { DrawerHeader } from "#/src/DrawerHeader.tsx";
import { DrawerOverlay, type DrawerOverlayProps } from "#/src/DrawerOverlay.tsx";
import { DrawerRoot } from "#/src/DrawerRoot.tsx";
import { DrawerTitle } from "#/src/DrawerTitle.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
});

export type DrawerProps = ElementProps<
  "div",
  typeof styles,
  DrawerRootOwnProps & {
    /** The Drawer's heading, and the accessible name of its dialog. A Drawer without one needs an `aria-label` of its own, in `attributes.content`. */
    label?: JSX.Element;
    /** On unless `false`: a dim layer covers the page behind the Drawer. */
    withOverlay?: boolean;
    /** The props of the Drawer's `Drawer.Overlay`. */
    overlayProps?: DrawerOverlayProps;
    /** On unless `false`: the header holds the Close button. With `false` and no `label` there is no header. */
    withCloseButton?: boolean;
    /** The props of the Drawer's `Drawer.CloseButton`, a `CloseButton`. */
    closeButtonProps?: DrawerCloseButtonProps;
  },
  DrawerPart
>;

const defaults = defaultsOf<DrawerProps>("Drawer")({
  withOverlay: true,
  withCloseButton: true,
  ...drawerRootDefaults,
});

export function Drawer(rawProps: DrawerProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("Drawer", styles, props, {
    keep: [
      "label",
      "children",
      "size",
      "withOverlay",
      "overlayProps",
      "withCloseButton",
      "closeButtonProps",
    ],
    wraps: drawerParts,
  });
  return (
    <DrawerRoot {...root} size={props.size}>
      <Show when={props.withOverlay}>
        <DrawerOverlay {...props.overlayProps} />
      </Show>
      <DrawerContent>
        <LabelledHeader
          header={DrawerHeader}
          title={DrawerTitle}
          closeButton={DrawerCloseButton}
          label={props.label}
          withCloseButton={props.withCloseButton}
          closeButtonProps={props.closeButtonProps}
        />
        <DrawerBody>{props.children}</DrawerBody>
      </DrawerContent>
    </DrawerRoot>
  );
}

Drawer.Root = DrawerRoot;
Drawer.Overlay = DrawerOverlay;
Drawer.Content = DrawerContent;
Drawer.Header = DrawerHeader;
Drawer.Title = DrawerTitle;
Drawer.CloseButton = DrawerCloseButton;
Drawer.Body = DrawerBody;
Drawer.Footer = DrawerFooter;
Drawer.classes = stableClassesLike("Drawer", DrawerRoot.classes);
Drawer.extend = extend<DrawerProps>;
Drawer.withProps = withProps(Drawer);
