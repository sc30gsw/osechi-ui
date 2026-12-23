import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import {
  type ModalPart,
  modalParts,
  modalRootDefaults,
  type ModalRootOwnProps,
} from "#/src/modal-base.ts";
import { ModalBody } from "#/src/ModalBody.tsx";
import { ModalCloseButton, type ModalCloseButtonProps } from "#/src/ModalCloseButton.tsx";
import { ModalLabelledHeader } from "#/src/modal-labelled-header.tsx";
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
import { stableClass } from "#/src/stable-class.ts";
import { type DisplayPropName, displayPropNames } from "#/src/style-prop-table.ts";

const styles = stylex.create({
  root: {},
});

export type ModalProps = ElementProps<
  "div",
  typeof styles,
  ModalRootOwnProps & {
    /** The dialog's heading, and its accessible name. A Modal without one needs an `aria-label` of its own, in `attributes.content`. */
    label?: JSX.Element;
    /** On unless `false`: a dim layer covers the page behind the Modal. */
    withOverlay?: boolean;
    /** The props of the Modal's `Modal.Overlay`. */
    overlayProps?: ModalOverlayProps;
    /** On unless `false`: the header holds the Close button. With `false` and no `label` there is no header. */
    withCloseButton?: boolean;
    /** The props of the Modal's `Modal.CloseButton`, a `CloseButton`. */
    closeButtonProps?: ModalCloseButtonProps;
  } & Partial<Record<DisplayPropName, never>>,
  ModalPart
>;

const defaults = defaultsOf<ModalProps>("Modal")({
  withOverlay: true,
  withCloseButton: true,
  ...modalRootDefaults,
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
    wraps: modalParts,
  });
  return (
    <ModalRoot {...root} size={props.size}>
      <Show when={props.withOverlay}>
        <ModalOverlay {...props.overlayProps} />
      </Show>
      <ModalContent>
        <ModalLabelledHeader
          label={props.label}
          withCloseButton={props.withCloseButton}
          closeButtonProps={props.closeButtonProps}
        />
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
Modal.classes = {
  root: stableClass("Modal", "root"),
  overlay: stableClass("Modal", "overlay"),
  content: stableClass("Modal", "content"),
  header: stableClass("Modal", "header"),
  title: stableClass("Modal", "title"),
  close: stableClass("Modal", "close"),
  body: stableClass("Modal", "body"),
};
Modal.extend = extend<ModalProps>;
Modal.withProps = withProps(Modal);
