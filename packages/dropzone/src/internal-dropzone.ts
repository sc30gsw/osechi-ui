import { createEffect, createSignal, onCleanup } from "solid-js";
import { acceptOfDrop, pickerTypes } from "#/src/internal-accept.ts";
import { type DragTargets, targetsAfter } from "#/src/internal-drag-targets.ts";
import {
  type DragShown,
  type DropzoneSignal,
  type DropzoneStates,
  shownWhile,
  statesAfter,
} from "#/src/internal-dropzone-states.ts";
import { type FileRules, judgeDrag, judgeDrop } from "#/src/internal-file-rules.ts";
import {
  carriesFiles,
  draggedItems,
  type FilesSource,
  readFiles,
  withPath,
} from "#/src/internal-read-files.ts";
import type { FileRejection, FileWithPath } from "#/src/types.ts";

type ReadItems = (source: FilesSource) => Promise<(File | DataTransferItem)[]>;

export type DropzoneOptions = FileRules & {
  readonly takesFiles: boolean;
  readonly activateOnClick: boolean;
  readonly activateOnDrag: boolean;
  readonly activateOnKeyboard: boolean;
  readonly dragEventsBubbling: boolean;
  readonly preventDropOnDocument: boolean;
  readonly useFsAccessApi: boolean;
  readonly getFilesFromEvent?: ReadItems | undefined;
  readonly onDropAny?: ((files: FileWithPath[], rejections: FileRejection[]) => void) | undefined;
  readonly onDrop?: ((files: FileWithPath[]) => void) | undefined;
  readonly onReject?: ((rejections: FileRejection[]) => void) | undefined;
  readonly onDragEnter?: ((event: DragEvent) => void) | undefined;
  readonly onDragOver?: ((event: DragEvent) => void) | undefined;
  readonly onDragLeave?: ((event: DragEvent) => void) | undefined;
  readonly onFileDialogOpen?: (() => void) | undefined;
  readonly onFileDialogCancel?: (() => void) | undefined;
};

type Read = { readonly source: FilesSource };

type PickFiles = (options: {
  multiple: boolean;
  types?: ReturnType<typeof pickerTypes>;
}) => Promise<FileSystemFileHandle[]>;

export type DropzoneController = {
  shown: () => DragShown;
  accept: () => string | undefined;
  open: () => void;
  inputRef: (input: HTMLInputElement) => void;
  rootHandlers: {
    onClick: () => void;
    onKeyDown: (event: KeyboardEvent) => void;
    onDragEnter: (event: DragEvent) => void;
    onDragOver: (event: DragEvent) => void;
    onDragLeave: (event: DragEvent) => void;
    onDrop: (event: DragEvent) => void;
    onPaste: (event: ClipboardEvent) => void;
  };
  inputHandlers: {
    onChange: (event: Event) => void;
    onCancel: () => void;
    onClick: (event: Event) => void;
  };
};

function isFile(item: File | DataTransferItem): item is File {
  return !("getAsFile" in item);
}

function filePicker(): PickFiles | undefined {
  const pick: unknown = Reflect.get(window, "showOpenFilePicker");
  return window.isSecureContext && typeof pick === "function" ? pick.bind(window) : undefined;
}

function nameOf(error: unknown): unknown {
  return typeof error === "object" && error !== null ? Reflect.get(error, "name") : undefined;
}

async function outcomeOf<Value>(
  work: () => Promise<Value>,
): Promise<{ value: Value } | { error: unknown }> {
  try {
    return { value: await work() };
  } catch (error) {
    return { error };
  }
}

export function createDropzone(options: DropzoneOptions): DropzoneController {
  const initial: DropzoneStates<Read> = {
    shown: "idle",
    dialogOpen: false,
    dragRead: undefined,
    dropRead: undefined,
  };
  const held: {
    states: DropzoneStates<Read>;
    dragTargets: DragTargets<EventTarget>;
    input: HTMLInputElement | undefined;
    pickerRefused: boolean;
    live: boolean;
  } = { states: initial, dragTargets: [], input: undefined, pickerRefused: false, live: true };
  const [states, setStates] = createSignal(initial);
  onCleanup(() => {
    held.live = false;
  });

  const advance = (signal: DropzoneSignal<Read>) => {
    if (!held.live) return;
    held.states = statesAfter(held.states, signal);
    setStates(held.states);
  };
  const takes = () => held.live && options.takesFiles;
  const takesDrags = () => takes() && options.activateOnDrag;

  const judgeDragged = async (read: Read, event: DragEvent) => {
    const readItems = options.getFilesFromEvent;
    const items = readItems
      ? await outcomeOf(() => readItems(event))
      : { value: draggedItems(event) };
    if (!held.live) return;
    if ("error" in items) {
      if (held.states.dragRead === read) reportError(items.error);
      advance({ type: "readEnded", read });
      return;
    }
    advance({ type: "dragJudged", read, shown: judgeDrag(items.value, options) });
  };

  const filesOf = async (source: FilesSource): Promise<FileWithPath[]> =>
    options.getFilesFromEvent === undefined
      ? readFiles(source)
      : (await options.getFilesFromEvent(source))
          .flatMap((item) => (isFile(item) ? item : (item.getAsFile() ?? [])))
          .map((file) => withPath(file));

  const deliver = (files: readonly FileWithPath[]) => {
    const { accepted, rejected } = judgeDrop(files, options);
    options.onDropAny?.(accepted, rejected);
    if (rejected.length > 0) options.onReject?.(rejected);
    if (accepted.length > 0) options.onDrop?.(accepted);
  };

  const receive = async (read: Read) => {
    const files = await outcomeOf(() => filesOf(read.source));
    if (held.states.dropRead !== read || !held.live) return;
    advance({ type: "readEnded", read });
    if ("error" in files) {
      reportError(files.error);
      return;
    }
    deliver(files.value);
  };

  const cancel = () => {
    if (!held.live || !held.states.dialogOpen) return;
    advance({ type: "dialogCancelled" });
    options.onFileDialogCancel?.();
  };

  const openInput = () => {
    if (held.input === undefined) return;
    held.input.value = "";
    held.input.click();
  };

  const openPicker = async (pick: PickFiles) => {
    const { multiple, accept } = options;
    const picked = await outcomeOf(() => pick({ multiple, types: pickerTypes(accept) }));
    if (!held.live) return;
    if ("value" in picked) {
      const read = takes() ? { source: picked.value } : undefined;
      advance({ type: "picked", read });
      if (read !== undefined) await receive(read);
      return;
    }
    const name = nameOf(picked.error);
    if (name === "SecurityError" || name === "NotAllowedError") {
      held.pickerRefused = true;
      openInput();
      return;
    }
    if (name !== "AbortError") reportError(picked.error);
    cancel();
  };

  const open = () => {
    if (!takes() || held.input === undefined) return;
    advance({ type: "dialogOpened" });
    options.onFileDialogOpen?.();
    const pick = options.useFsAccessApi && !held.pickerRefused ? filePicker() : undefined;
    if (pick === undefined) openInput();
    else void openPicker(pick);
  };

  const claim = (event: Event) => {
    event.preventDefault();
    if (!options.dragEventsBubbling) event.stopPropagation();
  };

  const leaveDrag = () => {
    held.dragTargets = [];
    advance({ type: "dragLeft" });
  };

  createEffect(
    () => options.preventDropOnDocument,
    (prevents) => {
      const prevent = (event: Event) => {
        if (prevents) event.preventDefault();
      };
      document.addEventListener("dragover", prevent);
      document.addEventListener("drop", prevent);
      document.addEventListener("drop", leaveDrag);
      return () => {
        document.removeEventListener("dragover", prevent);
        document.removeEventListener("drop", prevent);
        document.removeEventListener("drop", leaveDrag);
      };
    },
  );

  return {
    shown: () => shownWhile(states(), options.takesFiles && options.activateOnDrag),
    accept: () => acceptOfDrop(options.accept),
    open,
    inputRef: (input) => {
      held.input = input;
    },
    rootHandlers: {
      onClick: () => {
        if (takes() && options.activateOnClick) open();
      },
      onKeyDown: (event) => {
        if (!takes() || !options.activateOnKeyboard || event.target !== event.currentTarget) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        open();
      },
      onDragEnter: (event) => {
        if (!takesDrags()) return;
        claim(event);
        held.dragTargets = targetsAfter(held.dragTargets, {
          type: "entered",
          target: event.target ?? document,
        });
        const read = { source: event };
        if (!carriesFiles(event)) return;
        advance({ type: "dragEntered", read });
        if (held.states.dragRead !== read) return;
        void judgeDragged(read, event);
        options.onDragEnter?.(event);
      },
      onDragOver: (event) => {
        if (!takesDrags()) return;
        claim(event);
        if (held.states.dialogOpen || !carriesFiles(event)) return;
        if (event.dataTransfer !== null) event.dataTransfer.dropEffect = "copy";
        options.onDragOver?.(event);
      },
      onDragLeave: (event) => {
        const root = event.currentTarget;
        held.dragTargets = targetsAfter(held.dragTargets, {
          type: "left",
          target: event.target ?? document,
          isInside: (target) => root !== null && (root as Node).contains(target as Node),
        });
        if (held.dragTargets.length === 0) advance({ type: "dragLeft" });
        if (!takesDrags()) return;
        claim(event);
        if (held.dragTargets.length === 0 && carriesFiles(event)) options.onDragLeave?.(event);
      },
      onDrop: (event) => {
        held.dragTargets = [];
        const read = takesDrags() && carriesFiles(event) ? { source: event } : undefined;
        advance({ type: "dropped", read });
        if (!takesDrags()) return;
        claim(event);
        if (read !== undefined && held.states.dropRead === read) void receive(read);
      },
      onPaste: (event) => {
        if (!takes() || !carriesFiles(event)) return;
        claim(event);
        const read = { source: event };
        advance({ type: "pasted", read });
        void receive(read);
      },
    },
    inputHandlers: {
      onChange: (event) => {
        const read = takes() ? { source: event } : undefined;
        advance({ type: "picked", read });
        if (read !== undefined) void receive(read);
      },
      onCancel: cancel,
      onClick: (event) => event.stopPropagation(),
    },
  };
}
