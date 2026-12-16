import * as stylex from "@stylexjs/stylex";
import { createEffect, createUniqueId, Show, untrack, useContext } from "solid-js";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import { createBehaviour, dialog } from "#/src/headless.ts";
import { ModalBody } from "#/src/ModalBody.tsx";
import { ModalCloseButton } from "#/src/ModalCloseButton.tsx";
import { ModalContent } from "#/src/ModalContent.tsx";
import { ModalHeader } from "#/src/ModalHeader.tsx";
import { ModalOverlay } from "#/src/ModalOverlay.tsx";
import { ModalRoot } from "#/src/ModalRoot.tsx";
import { ModalStack } from "#/src/modal-stack-provider.tsx";
import { ModalTitle } from "#/src/ModalTitle.tsx";
import { ModalStackContext } from "#/src/modal-stack-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  type OpenedProps,
  type PartAttributes,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { type DisplayPropName, displayPropNames } from "#/src/style-prop-table.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    display: "contents",
  },
  content: {
    backgroundColor: tokens["--osechi-color-body"],
    borderColor: tokens["--osechi-color-border"],
    borderRadius: tokens["--osechi-radius-md"],
    borderStyle: "solid",
    borderWidth: "1px",
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    height: "fit-content",
    inset: 0,
    margin: "auto",
    maxHeight: "calc(100% - 2rem)",
    maxWidth: "min(32rem, calc(100vw - 2rem))",
    overflow: "auto",
    overscrollBehavior: "contain",
    padding: 0,
    width: "100%",
  },
  overlay: {
    backgroundColor: {
      default: tokens["--osechi-color-backdrop"],
      "[data-covered]": "transparent",
    },
    border: 0,
    height: "100%",
    inset: 0,
    margin: 0,
    overflow: "hidden",
    overscrollBehavior: "contain",
    padding: 0,
    pointerEvents: {
      default: null,
      "[data-through]": "none",
    },
    width: "100%",
  },
  header: {
    alignItems: "center",
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    justifyContent: "space-between",
    paddingBlock: "0.5rem",
    paddingInline: "1rem",
  },
  title: {
    fontSize: "1.125rem",
    margin: 0,
  },
  close: {
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      ":hover": tokens["--osechi-color-surface"],
    },
    borderRadius: "9999px",
    borderWidth: 0,
    color: "inherit",
    cursor: "pointer",
    display: "inline-flex",
    fontFamily: "inherit",
    height: "1.75rem",
    justifyContent: "center",
    padding: 0,
    width: "1.75rem",
  },
  body: {
    padding: "1rem",
  },
});

export type ModalProps = ElementProps<
  "div",
  typeof styles,
  OpenedProps & {
    /** The dialog's heading, and its accessible name. */
    label: string;
    /** On unless `false`: a dim layer covers the page behind the Modal. */
    withOverlay?: boolean;
    /** Names the Modal in a `Modal.Stack`. Of the stack's open Modals only the one opened last draws its overlay. */
    stackId?: string;
    /** On unless `false`: the header holds the Close button. */
    withCloseButton?: boolean;
    /** Attributes of the Close button, such as its `aria-label`. */
    closeButtonProps?: PartAttributes;
    /** On unless `false`: Escape asks to close the Modal. With `trapFocus` false, only while focus is inside it. */
    closeOnEscape?: boolean;
    /** On unless `false`: a press outside the Modal asks to close it. */
    closeOnClickOutside?: boolean;
    /** On unless `false`: focus stays inside the open Modal; `false` also leaves the page behind it usable and the dialog not `aria-modal`. */
    trapFocus?: boolean;
    /** On unless `false`: closing the Modal returns focus to where it was before it opened. */
    returnFocus?: boolean;
    /** On unless `false`: the page behind the open Modal does not scroll; `false` also leaves it clickable and the dialog not `aria-modal`, because the UI SDK ties the three together. A Modal with `trapFocus` false leaves the page scrollable whatever this is. */
    lockScroll?: boolean;
    /** Keeps the Modal's content mounted while it is closed. */
    keepMounted?: boolean;
    /** How a kept closed Modal is hidden: `activity` by its `hidden` attribute, `display-none` also by `display: none` in its style. */
    keepMountedMode?: KeepMountedMode;
  } & Partial<Record<DisplayPropName, never>>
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

const modalOf = (trapFocus: boolean, lockScroll: boolean): boolean | "trap-focus" =>
  trapFocus ? (lockScroll ? true : "trap-focus") : false;

export function Modal(rawProps: ModalProps) {
  const props = withDefaults(defaults, rawProps);
  const titleId = createUniqueId();
  const modal = () => modalOf(props.trapFocus, props.lockScroll);
  const stack = useContext(ModalStackContext);
  const stacked = () => (stack === null ? undefined : props.stackId);
  createEffect(
    () => (props.opened ? stacked() : undefined),
    (id) => {
      if (id === undefined) return;
      stack?.add(id);
      return () => stack?.remove(id);
    },
  );
  const behaviour = createBehaviour(dialog, () => ({
    open: props.opened,
    modal: modal(),
    closeOnOutsidePress: props.closeOnClickOutside,
    onOpenChange: (open, details) => {
      if (open) return;
      details.cancel();
      if (details.reason === "escape-key" && !untrack(() => props.closeOnEscape)) return;
      untrack(() => props.onClose)?.();
    },
  }));
  const isShown = () => behaviour.present("content");
  const covered = () => {
    const id = stacked();
    return id !== undefined && stack?.isCovered(id) === true;
  };
  const { root, part } = behaviour.bind(
    createParts("Modal", styles, props, {
      attributesOf: {
        close: () => props.closeButtonProps,
        overlay: () => ({
          "data-through": modal() !== true,
          "data-covered": covered(),
        }),
      },
      keep: [
        "label",
        "children",
        "opened",
        "onClose",
        "withOverlay",
        "withCloseButton",
        "closeButtonProps",
        "stackId",
        "closeOnEscape",
        "closeOnClickOutside",
        "trapFocus",
        "returnFocus",
        "lockScroll",
        "keepMounted",
        "keepMountedMode",
        ...displayPropNames,
      ],
      hiddenByStyle: () =>
        props.keepMounted && props.keepMountedMode === "display-none" && !isShown(),
    }),
    {
      content: {
        slot: "content",
        props: () => ({ finalFocus: props.returnFocus ? "trigger" : "none", keepMounted: true }),
      },
      overlay: { slot: "backdrop" },
      title: { slot: "title" },
      close: { slot: "close" },
    },
  );

  return (
    <div {...root}>
      <Show when={props.withOverlay}>
        <div {...part("overlay")} />
      </Show>
      <div {...part("content")} aria-labelledby={titleId}>
        <Show when={props.keepMounted || isShown()}>
          <header {...part("header")}>
            <h2 {...part("title")} id={titleId}>
              {props.label}
            </h2>
            <Show when={props.withCloseButton}>
              <button aria-label="Close" {...part("close")}>
                <svg viewBox="0 0 15 15" width="1em" height="1em" fill="none" aria-hidden="true">
                  <path
                    d="M3.22 3.22a.75.75 0 0 1 1.06 0L7.5 6.44l3.22-3.22a.75.75 0 1 1 1.06 1.06L8.56 7.5l3.22 3.22a.75.75 0 1 1-1.06 1.06L7.5 8.56l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.44 7.5 3.22 4.28a.75.75 0 0 1 0-1.06Z"
                    fill="currentColor"
                  />
                </svg>
              </button>
            </Show>
          </header>
          <div {...part("body")}>{props.children}</div>
        </Show>
      </div>
    </div>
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
