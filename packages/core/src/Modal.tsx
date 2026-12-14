import * as stylex from "@stylexjs/stylex";
import { createUniqueId, untrack } from "solid-js";
import { createBehaviour, dialog } from "#/src/headless.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  type OpenedProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { type DisplayPropName, displayPropNames } from "#/src/style-prop-table.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    backgroundColor: tokens["--osechi-color-body"],
    borderColor: tokens["--osechi-color-border"],
    borderRadius: tokens["--osechi-radius-md"],
    borderStyle: "solid",
    borderWidth: "1px",
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    inset: 0,
    margin: "auto",
    maxWidth: "min(32rem, calc(100vw - 2rem))",
    overscrollBehavior: "contain",
    padding: 0,
    width: "100%",
  },
  overlay: {
    backgroundColor: tokens["--osechi-color-backdrop"],
    border: 0,
    height: "100%",
    inset: 0,
    margin: 0,
    overflow: "hidden",
    overscrollBehavior: "contain",
    padding: 0,
    width: "100%",
  },
  header: {
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
    paddingBlock: "0.5rem",
    paddingInline: "1rem",
  },
  heading: {
    fontSize: "1.125rem",
    margin: 0,
  },
  close: {
    backgroundColor: "transparent",
    borderWidth: 0,
    cursor: "pointer",
    fontFamily: "inherit",
    fontSize: "1.25rem",
  },
  content: {
    padding: "1rem",
  },
});

export type ModalProps = ElementProps<
  "div",
  typeof styles,
  OpenedProps & {
    /** The dialog's heading, and its accessible name. */
    label: string;
  } & Partial<Record<DisplayPropName, never>>
>;

const defaults = defaultsOf<ModalProps>("Modal")({});

export function Modal(rawProps: ModalProps) {
  const props = withDefaults(defaults, rawProps);
  const headingId = createUniqueId();
  const behaviour = createBehaviour(dialog, () => ({
    open: props.opened,
    onOpenChange: (open: boolean, details: { cancel: () => void }) => {
      if (open) return;
      details.cancel();
      untrack(() => props.onClose)?.();
    },
  }));
  const { root, part } = behaviour.bind(
    createParts("Modal", styles, props, {
      keep: ["label", "children", "opened", ...displayPropNames],
      own: { "aria-labelledby": headingId },
    }),
    {
      root: { slot: "content" },
      overlay: { slot: "backdrop" },
      heading: { slot: "title" },
      close: { slot: "close" },
    },
  );

  return (
    <>
      <div {...root}>
        <header {...part("header")}>
          <h2 {...part("heading")} id={headingId}>
            {props.label}
          </h2>
          <button {...part("close")} aria-label="Close">
            ×
          </button>
        </header>
        <div {...part("content")}>{props.children}</div>
      </div>
      <div {...part("overlay")} />
    </>
  );
}

Modal.extend = extend<ModalProps>;
Modal.withProps = withProps(Modal);
