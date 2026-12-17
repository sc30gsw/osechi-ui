import * as stylex from "@stylexjs/stylex";
import { Show } from "solid-js";
import type { ModalPart, ModalRootOwnProps } from "#/src/modal-base.ts";
import { ModalBody } from "#/src/ModalBody.tsx";
import { ModalCloseButton, type ModalCloseButtonProps } from "#/src/ModalCloseButton.tsx";
import { ModalContent } from "#/src/ModalContent.tsx";
import { ModalHeader } from "#/src/ModalHeader.tsx";
import { ModalOverlay, type ModalOverlayProps } from "#/src/ModalOverlay.tsx";
import { ModalRoot } from "#/src/ModalRoot.tsx";
import { ModalStack } from "#/src/modal-stack-provider.tsx";
import { ModalTitle } from "#/src/ModalTitle.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { type DisplayPropName, displayPropNames } from "#/src/style-prop-table.ts";

const styles = stylex.create({
  root: {},
});

export type ModalProps = ElementProps<
  "div",
  typeof styles,
  ModalRootOwnProps & {
    /** The dialog's heading, and its accessible name. */
    label: string;
    /** On unless `false`: a dim layer covers the page behind the Modal. */
    withOverlay?: boolean;
    /** The props of the Modal's `Modal.Overlay`. */
    overlayProps?: ModalOverlayProps;
    /** On unless `false`: the header holds the Close button. */
    withCloseButton?: boolean;
    /** The props of the Modal's `Modal.CloseButton`, a `CloseButton`: its `aria-label`, `size`, `variant`, `radius`, `iconSize` or `icon`. */
    closeButtonProps?: ModalCloseButtonProps;
  } & Partial<Record<DisplayPropName, never>>,
  ModalPart
>;

const defaults = defaultsOf<ModalProps>("Modal")({
  withOverlay: true,
  withCloseButton: true,
  closeOnEscape: true,
  closeOnClickOutside: true,
  trapFocus: true,
  returnFocus: true,
  lockScroll: true,
  keepMounted: false,
  keepMountedMode: "activity",
});

export function Modal(rawProps: ModalProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("Modal", styles, props, {
    keep: [
      "label",
      "children",
      "size",
      "withOverlay",
      "overlayProps",
      "withCloseButton",
      "closeButtonProps",
      ...displayPropNames,
    ],
    wraps: ["overlay", "content", "header", "title", "close", "body"],
  });
  return (
    <ModalRoot {...root} size={props.size}>
      <Show when={props.withOverlay}>
        <ModalOverlay {...props.overlayProps} />
      </Show>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>{props.label}</ModalTitle>
          <Show when={props.withCloseButton}>
            <ModalCloseButton {...props.closeButtonProps} />
          </Show>
        </ModalHeader>
        <ModalBody>{props.children}</ModalBody>
      </ModalContent>
    </ModalRoot>
  );
}

Modal.Root = ModalRoot;
Modal.Overlay = ModalOverlay;
Modal.Content = ModalContent;
Modal.Header = ModalHeader;
Modal.Title = ModalTitle;
Modal.CloseButton = ModalCloseButton;
Modal.Body = ModalBody;
Modal.Stack = ModalStack;
Modal.extend = extend<ModalProps>;
Modal.withProps = withProps(Modal);
