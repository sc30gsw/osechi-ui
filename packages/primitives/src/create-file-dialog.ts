import { createEffect, onCleanup, untrack } from "solid-js";
import { accessUntracked, optionIfLoaded } from "#/src/internal-access.ts";
import { lookUp } from "#/src/internal-browser-api.ts";
import { type BrowserCallback, createBrowserValue } from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { createValue } from "#/src/internal-value.ts";
import type { BrowserValue, MaybeAccessor, ReadOnce } from "#/src/types.ts";

/**
 * Each option but `initialFiles` is read when the dialog opens, and one still loading then takes its
 * default. A callback is read when it is called.
 */
export type FileDialogOptions = {
  /** Whether the user can pick more than one file. Default `true`. */
  multiple?: MaybeAccessor<boolean | undefined>;
  /** The files the dialog offers, as the `accept` attribute of a file input. Default `*`. */
  accept?: MaybeAccessor<string | undefined>;
  /** The camera a phone opens instead, as the `capture` attribute: `user` or `environment`. */
  capture?: MaybeAccessor<string | undefined>;
  /** Whether the user picks a folder, and gets every file in it. Default `false`. */
  directory?: MaybeAccessor<boolean | undefined>;
  /** Whether `open` clears the files first, as `reset` does. Default `false`. */
  resetOnOpen?: MaybeAccessor<boolean | undefined>;
  /** The files `files` starts with. Read once. */
  initialFiles?: ReadOnce<FileList | readonly File[] | undefined>;
  /** Called with the files the user picked, and with `null` by `reset`. */
  onChange?: (files: FileList | null) => void;
  /** Called when the user closes the dialog and picks nothing. */
  onCancel?: () => void;
};

export type FileDialogReturn = {
  /** The files the user picked last, or `null`. */
  files: BrowserValue<FileList | null>;
  /** Opens the browser's file dialog. */
  open: () => void;
  /** Turns `files` to `null` and calls `onChange` with `null`. */
  reset: () => void;
};

type Dialog = { stop: () => void; answered: boolean };

type Picked = { files: FileList | null };

const fileListOf: BrowserCallback<[files: FileList | readonly File[]], FileList | null> = (
  files,
) => {
  if ("item" in files) return files;
  const Transfer = lookUp(window, "DataTransfer");
  if (!Transfer) return null;
  const transfer = new Transfer();
  for (const file of files) transfer.items.add(file);
  return transfer.files;
};

const hiddenFileInput: BrowserCallback<[], HTMLInputElement> = () => {
  const input = document.createElement("input");
  input.type = "file";
  input.style.display = "none";
  return input;
};

/**
 * Asks the user for files with the browser's dialog, with no file input in your markup.
 *
 * It keeps one hidden file input at the end of the page's body, and `open` puts a new one in its
 * place, so picking the same files again counts. Each pick replaces `files` and calls `onChange`. A
 * dialog the user closes without a pick calls `onCancel` and leaves `files` as they are. After its
 * owner is disposed the input is gone, and a pick in a dialog still open calls nothing.
 *
 * `files` is `null` on the server and while the page hydrates, `initialFiles` given or not. While
 * `initialFiles` still loads, `files` waits for it, or for the first pick or `reset`. `open` and
 * `reset` do nothing during the server render, and nothing once the owner is disposed. Call
 * `open` from an event handler, since a browser opens no dialog anywhere else.
 *
 * ```tsx
 * const { open, files } = createFileDialog({ accept: "image/*", multiple: false });
 * return <button onClick={open}>{files()?.[0]?.name ?? "Choose a photo"}</button>;
 * ```
 */
export function createFileDialog(options: FileDialogOptions = {}): FileDialogReturn {
  const picked = createValue<Picked | undefined>(undefined);
  const files = createBrowserValue<FileList | null, Picked | undefined>(
    (deliver, _keep, latest) => {
      if (latest) return deliver(latest.files);
      const initial = accessUntracked(options.initialFiles);
      deliver(initial ? fileListOf(initial) : null);
    },
    { loadingValue: null, config: picked.get },
  );
  const take = (next: FileList | null) => {
    const { changed } = picked.update(() => ({ files: next }));
    if (changed) untrack(() => options.onChange?.(next));
  };

  const held: { input: HTMLInputElement | undefined } = { input: undefined };
  const dialogs = new Set<Dialog>();
  const putInput: BrowserCallback<[], HTMLInputElement> = () => {
    const input = hiddenFileInput();
    input.multiple = optionIfLoaded(() => options.multiple) ?? true;
    input.accept = optionIfLoaded(() => options.accept) ?? "*";
    input.webkitdirectory = optionIfLoaded(() => options.directory) ?? false;
    const capture = optionIfLoaded(() => options.capture);
    if (capture) input.setAttribute("capture", capture);
    const once = (event: "change" | "cancel", run: () => void) => {
      const stop = watchEvents(input, [event], () => {
        stop();
        dialog.answered = true;
        run();
      });
      return stop;
    };
    const dialog: Dialog = {
      answered: false,
      stop: disposeAll([
        once("change", () => take(input.files)),
        once("cancel", () => untrack(() => options.onCancel?.())),
      ]),
    };
    for (const earlier of dialogs) {
      if (!earlier.answered) continue;
      earlier.stop();
      dialogs.delete(earlier);
    }
    dialogs.add(dialog);
    held.input?.remove();
    held.input = input;
    document.body.append(input);
    return input;
  };
  createEffect(
    () => undefined,
    () => {
      if (!held.input) putInput();
    },
  );
  onCleanup(() => {
    for (const { stop } of dialogs) stop();
    held.input?.remove();
  });

  const ask = createBrowserCommand(
    () => putInput().click(),
    () => undefined,
  );
  const open = createBrowserCommand(
    () => {
      if (optionIfLoaded(() => options.resetOnOpen)) take(null);
      ask();
    },
    () => undefined,
  );
  const reset = createBrowserCommand(
    () => take(null),
    () => undefined,
  );
  return { files, open, reset };
}
