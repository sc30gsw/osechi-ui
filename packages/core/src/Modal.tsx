import * as stylex from "@stylexjs/stylex";
import { createEffect, createUniqueId, onSettled } from "solid-js";
import { dismissOnOutsidePress, supportsClosedBy } from "#/src/light-dismiss.ts";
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
    color: tokens["--osechi-color-text"],
    maxWidth: "min(32rem, calc(100vw - 2rem))",
    overscrollBehavior: "contain",
    padding: 0,
    width: "100%",
    "::backdrop": {
      backgroundColor: tokens["--osechi-color-backdrop"],
      overflow: "hidden",
      overscrollBehavior: "contain",
    },
  },
  header: {
    alignItems: "center",
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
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
  "dialog",
  typeof styles,
  OpenedProps & {
    /** The dialog's heading, and its accessible name. */
    label: string;
    open?: never;
  } & Partial<Record<DisplayPropName, never>>
>;

const namesOpen = (key: PropertyKey) =>
  typeof key === "string" && /^(?:prop:|attr:)?open$/i.test(key);

const defaults = defaultsOf<ModalProps>("Modal")({});

export function Modal(rawProps: ModalProps) {
  const props = withDefaults(defaults, rawProps);
  const headingId = createUniqueId();
  const { root, part } = createParts("Modal", styles, props, {
    keep: ["label", "children", "opened", "open", "ref", ...displayPropNames],
    own: { "aria-labelledby": headingId, closedby: "any" },
    owns: namesOpen,
  });
  let dialog: HTMLDialogElement;

  createEffect(
    () => props.opened,
    (opened) => {
      if (opened && !dialog.open) dialog.showModal();
      if (!opened && dialog.open) dialog.close();
    },
  );

  onSettled(() => {
    if (!supportsClosedBy()) return dismissOnOutsidePress(dialog);
  });

  return (
    <dialog {...root} ref={[props.ref, (node: HTMLDialogElement) => (dialog = node)]}>
      <header {...part("header")}>
        <h2 {...part("heading")} id={headingId}>
          {props.label}
        </h2>
        <form method="dialog">
          <button {...part("close")} type="submit" aria-label="Close">
            ×
          </button>
        </form>
      </header>
      <div {...part("content")}>{props.children}</div>
    </dialog>
  );
}

Modal.extend = extend<ModalProps>;
Modal.withProps = withProps(Modal);
