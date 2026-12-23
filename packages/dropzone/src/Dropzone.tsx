import { type LoaderProps, LoadingOverlay, type OsechiColor } from "@osechi/core";
import {
  bindSlot,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  type VariableProp,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { primaryColors } from "@osechi/core/authoring/primary-colors.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { variantColors } from "@osechi/core/authoring/variant-colors.stylex";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { createEffect, merge, untrack } from "solid-js";
import { dropzoneVariables } from "#/src/Dropzone.variables.ts";
import { DropzoneFullScreen } from "#/src/DropzoneFullScreen.tsx";
import { DropzoneAccept, DropzoneIdle, DropzoneReject } from "#/src/dropzone-status.tsx";
import { createDropzone } from "#/src/internal-dropzone.ts";
import { DropzoneContext } from "#/src/internal-dropzone-context.ts";
import type { FilesSource } from "#/src/internal-read-files.ts";
import type { AcceptedFiles, FileError, FileRejection, FileWithPath } from "#/src/types.ts";

const opensOnClick = "[data-activate-on-click]:not([data-loading])";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  root: {
    backgroundColor: {
      default: tokens["--osechi-color-surface"],
      [`${opensOnClick}:hover`]: tokens["--osechi-color-surface-secondary"],
      ":is([data-accept], [data-reject])": variantColors.background,
    },
    borderColor: {
      default: tokens["--osechi-color-border"],
      ":is([data-accept], [data-reject])": variantColors.background,
    },
    borderRadius: `var(--dropzone-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]})))`,
    borderStyle: "dashed",
    borderWidth: "1px",
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-text"],
      ":is([data-accept], [data-reject])": variantColors.color,
    },
    cursor: { default: "default", [opensOnClick]: "pointer" },
    outlineColor: primaryColors["6"],
    outlineOffset: "0.125rem",
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: "0.125rem",
    padding: tokens["--osechi-spacing-md"],
    position: "relative",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: { default: "background-color, border-color", [reducedMotion]: "none" },
    transitionTimingFunction: "ease",
    userSelect: "none",
  },
  inner: {
    pointerEvents: { default: "none", "[data-enable-pointer-events]": "auto" },
    userSelect: "none",
  },
});

export type DropzoneVariant = "filled" | "light";

export type DropzoneProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The colour of the `Dropzone` while files that can be dropped are over it: the primary colour unless given. */
    acceptColor?: OsechiColor;
    /** The colour of the `Dropzone` while files that cannot be dropped are over it. */
    rejectColor?: OsechiColor;
    /** How `acceptColor` and `rejectColor` paint. */
    variant?: DropzoneVariant;
    radius?: VariableProp<typeof dropzoneVariables, "dropzone-radius">;
    /** Takes no files, by a drag, a paste, a press or `openRef`. */
    disabled?: boolean;
    /** Covers the content with a `LoadingOverlay`, and takes no files while it does. */
    loading?: boolean;
    /** The props of the `Loader` that `loading` shows. */
    loaderProps?: LoaderProps;
    /** Called with every drop, paste and pick: first the files that passed, then those that did not. */
    onDropAny?: (files: FileWithPath[], rejections: FileRejection[]) => void;
    /** Called with the files that passed, when there is one. */
    onDrop: (files: FileWithPath[]) => void;
    /** Called with the files that did not pass and why, when there is one. */
    onReject?: (rejections: FileRejection[]) => void;
    /** The files to take, every file unless given. A MIME type can end in a wildcard, as `image/*`. */
    accept?: AcceptedFiles;
    /** The largest file to take, in bytes. Any size unless given. */
    maxSize?: number;
    /** How many files one drop, paste or pick can give. The rest are rejected. */
    maxFiles?: number;
    /** `false` takes one file at a time. */
    multiple?: boolean;
    /** Checks each file after the other rules. What it returns is why the file is rejected, and `null` passes it. */
    validator?: (file: FileWithPath) => FileError | readonly FileError[] | null;
    /** Given the function that opens the file dialog, before the `Dropzone` is on the page. */
    openRef?: (open: () => void) => void;
    /** Opens the file dialog on a click. */
    activateOnClick?: boolean;
    /** Takes files by a drag. */
    activateOnDrag?: boolean;
    /** Opens the file dialog on Enter and Space, and makes the `Dropzone` a tab stop. */
    activateOnKeyboard?: boolean;
    /** `false` keeps drag events and pastes of files from the elements around the `Dropzone`. */
    dragEventsBubbling?: boolean;
    /** Keeps the browser from opening a file dropped beside the `Dropzone`. */
    preventDropOnDocument?: boolean;
    /** Opens the dialog of the File System Access API where the browser has it, so a picked file can be written to. */
    useFsAccessApi?: boolean;
    /** Reads the files of an event, or of the handles `useFsAccessApi` gives, in place of the `Dropzone`. */
    getFilesFromEvent?: (source: FilesSource) => Promise<(File | DataTransferItem)[]>;
    /** Called when a drag brings files over the `Dropzone`. */
    onDragEnter?: (event: DragEvent) => void;
    /** Called while a drag holds files over the `Dropzone`. */
    onDragOver?: (event: DragEvent) => void;
    /** Called when a drag takes its files away from the `Dropzone`. */
    onDragLeave?: (event: DragEvent) => void;
    /** Called as the file dialog opens. */
    onFileDialogOpen?: () => void;
    /** Called when the file dialog closes with no file. */
    onFileDialogCancel?: () => void;
    /** Focuses the `Dropzone` when it comes on the page. */
    autoFocus?: boolean;
    /** The `name` of the file input inside. */
    name?: string;
    /** Attributes of the file input inside. */
    inputProps?: JSX.InputHTMLAttributes<HTMLInputElement>;
    /** Lets the content take presses. Without it only an element whose own style says so can. */
    enablePointerEvents?: boolean;
  }
>;

const defaults = defaultsOf<DropzoneProps>(dropzoneVariables)({
  rejectColor: "red",
  variant: "light",
  multiple: true,
  activateOnClick: true,
  activateOnDrag: true,
  activateOnKeyboard: true,
  dragEventsBubbling: true,
  preventDropOnDocument: true,
  useFsAccessApi: false,
});

const inTheFlowButUnseen: JSX.CSSProperties = {
  border: 0,
  display: "block",
  height: 0,
  margin: 0,
  "max-width": 0,
  opacity: 0,
  overflow: "hidden",
  padding: 0,
  width: 0,
};

export function Dropzone(rawProps: DropzoneProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const takesFiles = () => !props.disabled && !props.loading;
  const zone = createDropzone(
    merge(props, {
      get takesFiles() {
        return takesFiles();
      },
    }),
  );
  const { shown } = zone;
  untrack(() => props.openRef)?.(zone.open);
  const painted = merge(props, {
    get color(): OsechiColor | undefined {
      if (shown() === "reject") return props.rejectColor;
      return props.acceptColor;
    },
  });
  const { root, part } = createParts(dropzoneVariables, styles, painted, {
    color: { variants: ["filled", "light"], default: "light" },
    keep: [
      "acceptColor",
      "rejectColor",
      "disabled",
      "loading",
      "loaderProps",
      "onDropAny",
      "onDrop",
      "onReject",
      "accept",
      "maxSize",
      "maxFiles",
      "multiple",
      "validator",
      "openRef",
      "activateOnClick",
      "activateOnDrag",
      "activateOnKeyboard",
      "dragEventsBubbling",
      "preventDropOnDocument",
      "useFsAccessApi",
      "getFilesFromEvent",
      "onDragEnter",
      "onDragOver",
      "onDragLeave",
      "onFileDialogOpen",
      "onFileDialogCancel",
      "autoFocus",
      "name",
      "inputProps",
      "enablePointerEvents",
      "children",
    ],
    variables: { "dropzone-radius": "radius" },
    mod: () => ({
      [shown()]: true,
      disabled: props.disabled,
      loading: props.loading,
      activateOnClick: props.activateOnClick,
    }),
  });
  let element: HTMLDivElement | undefined;
  createEffect(
    () => props.autoFocus && takesFiles(),
    (focuses) => {
      if (focuses) element?.focus();
    },
  );
  const bound = bindSlot(
    root,
    merge(zone.rootHandlers, {
      role: "presentation",
      ref: (given: HTMLDivElement) => {
        element = given;
      },
      get tabindex() {
        return takesFiles() && props.activateOnKeyboard ? 0 : undefined;
      },
    }),
    (attributes) => attributes,
  );
  const input = bindSlot(
    merge(() => props.inputProps ?? {}),
    merge(zone.inputHandlers, { ref: zone.inputRef }),
    (attributes) => attributes,
  );
  return (
    <DropzoneContext value={shown}>
      <div {...bound}>
        <LoadingOverlay
          visible={props.loading}
          overlayProps={{ radius: props.radius }}
          unstyled={props.unstyled}
          loaderProps={props.loaderProps}
        />
        <input
          type="file"
          aria-label="file upload"
          tabindex="-1"
          accept={zone.accept()}
          multiple={props.multiple}
          disabled={!takesFiles()}
          {...input}
          name={props.name ?? props.inputProps?.name}
          style={props.inputProps?.style ?? inTheFlowButUnseen}
        />
        <div
          {...part("inner")}
          data-enable-pointer-events={props.enablePointerEvents ? "" : undefined}
        >
          {props.children}
        </div>
      </div>
    </DropzoneContext>
  );
}

Dropzone.Accept = DropzoneAccept;
Dropzone.Reject = DropzoneReject;
Dropzone.Idle = DropzoneIdle;
Dropzone.FullScreen = DropzoneFullScreen;
Dropzone.classes = {
  root: stableClass("Dropzone", "root"),
  inner: stableClass("Dropzone", "inner"),
};
Dropzone.extend = extend<DropzoneProps>;
Dropzone.withProps = withProps(Dropzone);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    Dropzone: DropzoneProps;
  }
}
