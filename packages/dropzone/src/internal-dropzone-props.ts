import type { LoaderProps, OsechiColor, ProgressProps } from "@osechi/core";
import type { VariableProp } from "@osechi/core/authoring";
import type { JSX } from "@solidjs/web";
import type { dropzoneVariables } from "#/src/Dropzone.variables.ts";
import type { FilesSource } from "#/src/internal-read-files.ts";
import type { AcceptedFiles, FileError, FileRejection, FileWithPath } from "#/src/types.ts";

export type DropzoneOwnProps = {
  /** The colour of the `Dropzone` while files that can be dropped are over it: the primary colour unless given. */
  acceptColor?: OsechiColor;
  /** The colour of the `Dropzone` while files that cannot be dropped are over it. */
  rejectColor?: OsechiColor;
  /** How `acceptColor` and `rejectColor` paint. */
  variant?: "filled" | "light";
  radius?: VariableProp<typeof dropzoneVariables, "dropzone-radius">;
  /** Takes no files, by a drag, a paste, a press or `openRef`. */
  disabled?: boolean;
  /** Covers the content with a `LoadingOverlay`, and takes no files while it does. */
  loading?: boolean;
  /** What a screen reader hears while `loading`, "Loading" unless given. It is not seen. Give `""` when the `children` of `loaderProps` say it. */
  loadingLabel?: string;
  /** The props of the `Loader` that `loading` shows. */
  loaderProps?: LoaderProps;
  /** How much of an upload is done, from 0 to 100. While it is a number, the `Dropzone` takes no files, shows `Dropzone.Uploading` in place of `Dropzone.Idle`, and draws a `Progress` along its bottom edge. */
  progress?: number;
  /** The props of the `Progress` that `progress` shows. Its `aria-label` is "Upload progress" and its `size` is `sm` unless given. */
  progressProps?: Omit<ProgressProps, "value">;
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
  /** How many files one drop, paste or pick can give, any number when 0 or not given. The rest are rejected. */
  maxFiles?: number;
  /** `false` takes one file at a time. */
  multiple?: boolean;
  /** Checks each file as well as the other rules. It returns why the file is rejected, or `null` or an empty list to pass it. */
  validator?: (file: FileWithPath) => FileError | readonly FileError[] | null;
  /** Given the function that opens the file dialog, in the browser only and before the `Dropzone` is on the page. */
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
  /** Opens the dialog of the File System Access API where the browser has it. */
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
  /** The `name` of the file input inside. */
  name?: string;
  /** Attributes of the file input inside. */
  inputProps?: Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "value">;
  /** Lets the content take presses. Without it only an element whose own style says so can. */
  enablePointerEvents?: boolean;
};

export const dropzoneOwnKeys = [
  "acceptColor",
  "rejectColor",
  "disabled",
  "loading",
  "loadingLabel",
  "loaderProps",
  "progress",
  "progressProps",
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
  "name",
  "inputProps",
  "enablePointerEvents",
] as const satisfies readonly (keyof DropzoneOwnProps)[];

export function isDropzoneOwnKey(key: PropertyKey): key is (typeof dropzoneOwnKeys)[number] {
  return dropzoneOwnKeys.some((own) => own === key);
}
