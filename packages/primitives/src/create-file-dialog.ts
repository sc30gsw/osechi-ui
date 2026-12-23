import { accessUntracked } from "#/src/internal-access.ts";
import { lookUp } from "#/src/internal-browser-api.ts";
import { type BrowserCallback, createBrowserValue } from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { watchEvents } from "#/src/internal-listener.ts";
import type { BrowserValue, MaybeAccessor, ReadOnce } from "#/src/types.ts";

/** Each option but `initialFiles` is read when the dialog opens, and a callback when it is called. */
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

type Page = { input: HTMLInputElement; show: (files: FileList | null) => void };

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

/**
 * Asks the user for files with the browser's dialog, with no file input in your markup.
 *
 * It keeps one hidden file input at the end of the page's body, and `open` puts a new one in its
 * place, so picking the same files again counts. Each pick replaces `files` and calls `onChange`. A
 * dialog the user closes without a pick calls `onCancel` and leaves `files` as they are. After its
 * owner is disposed the input is gone, and a pick in a dialog still open calls nothing.
 *
 * `files` is `null` on the server and while the page hydrates, `initialFiles` given or not. `open`
 * and `reset` do nothing during the server render, and nothing once the owner is disposed. Call
 * `open` from an event handler, since a browser opens no dialog anywhere else.
 *
 * ```tsx
 * const { open, files } = createFileDialog({ accept: "image/*", multiple: false });
 * return <button onClick={open}>{files()?.[0]?.name ?? "Choose a photo"}</button>;
 * ```
 */
export function createFileDialog(options: FileDialogOptions = {}): FileDialogReturn {
  const held: { page: Page | undefined } = { page: undefined };
  const waiting = new Set<() => void>();
  const putInput: BrowserCallback<[show: Page["show"]], HTMLInputElement> = (show) => {
    const input = document.createElement("input");
    input.type = "file";
    input.hidden = true;
    input.multiple = accessUntracked(options.multiple) ?? true;
    input.accept = accessUntracked(options.accept) ?? "*";
    input.webkitdirectory = accessUntracked(options.directory) ?? false;
    const capture = accessUntracked(options.capture);
    if (capture) input.setAttribute("capture", capture);
    const once = (event: "change" | "cancel", run: () => void) => {
      const stop = watchEvents(input, [event], () => {
        stop();
        waiting.delete(stop);
        run();
      });
      waiting.add(stop);
    };
    once("change", () => {
      show(input.files);
      options.onChange?.(input.files);
    });
    once("cancel", () => options.onCancel?.());
    held.page?.input.remove();
    held.page = { input, show };
    document.body.append(input);
    return input;
  };
  const files = createBrowserValue<FileList | null>(
    (deliver, keep) => {
      const initial = accessUntracked(options.initialFiles);
      deliver(initial ? fileListOf(initial) : null);
      putInput(deliver);
      keep(() => {
        for (const stop of waiting) stop();
        held.page?.input.remove();
        held.page = undefined;
      });
    },
    { loadingValue: null },
  );
  const clear = () => {
    held.page?.show(null);
    options.onChange?.(null);
  };
  const open = createBrowserCommand(
    () => {
      if (!held.page) return;
      if (accessUntracked(options.resetOnOpen)) clear();
      putInput(held.page.show).click();
    },
    () => undefined,
  );
  const reset = createBrowserCommand(clear, () => undefined);
  return { files, open, reset };
}
