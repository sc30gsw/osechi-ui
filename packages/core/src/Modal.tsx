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
import { LabelledHeader } from "#/src/labelled-header.tsx";
import { ModalContent } from "#/src/ModalContent.tsx";
import { ModalFooter } from "#/src/ModalFooter.tsx";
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
import { stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
});

export type ModalProps = ElementProps<
  "div",
  typeof styles,
  ModalRootOwnProps & {
    /** The dialog's heading, and its accessible name. A Modal without one needs an `aria-label` of its own, in `attributes.content`. */
    label?: JSX.Element;
    /** On unless `false`: a dim layer covers the page behind the Modal. A `Modal.Stack` shows one for all its Modals, the one of the lowest that is open. */
    withOverlay?: boolean;
    /** The props of the Modal's `Modal.Overlay`. */
    overlayProps?: ModalOverlayProps;
    /** On unless `false`: the header holds the Close button. With `false` and no `label` there is no header. */
    withCloseButton?: boolean;
    /** The props of the Modal's `Modal.CloseButton`, a `CloseButton`. */
    closeButtonProps?: ModalCloseButtonProps;
  },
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
    ],
    wraps: modalParts,
  });
  return (
    <ModalRoot {...root} size={props.size}>
      <Show when={props.withOverlay}>
        <ModalOverlay {...props.overlayProps} />
      </Show>
      <ModalContent>
        <LabelledHeader
          header={ModalHeader}
          title={ModalTitle}
          closeButton={ModalCloseButton}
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
Modal.Footer = ModalFooter;
Modal.Stack = ModalStack;
Modal.classes = stableClassesLike("Modal", ModalRoot.classes);
Modal.extend = extend<ModalProps>;
Modal.withProps = withProps(Modal);
