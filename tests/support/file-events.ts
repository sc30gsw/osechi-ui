export function png(name = "a.png"): File {
  return new File(["x"], name, { type: "image/png" });
}

export function dataOf(files: readonly File[]): DataTransfer {
  const data = new DataTransfer();
  for (const file of files) data.items.add(file);
  return data;
}

export function textData(): DataTransfer {
  const data = new DataTransfer();
  data.setData("text/plain", "words");
  return data;
}

export function drag(
  target: EventTarget,
  type: "dragenter" | "dragover" | "dragleave" | "drop",
  files: readonly File[] | DataTransfer = [png()],
): DragEvent {
  const event = new DragEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    dataTransfer: files instanceof DataTransfer ? files : dataOf(files),
  });
  target.dispatchEvent(event);
  return event;
}

export function pasteOf(data: DataTransfer): ClipboardEvent {
  return Object.defineProperty(
    new ClipboardEvent("paste", { bubbles: true, cancelable: true }),
    "clipboardData",
    { value: data },
  );
}

export function paste(target: EventTarget, data: DataTransfer): ClipboardEvent {
  const event = pasteOf(data);
  target.dispatchEvent(event);
  return event;
}

export function pick(input: HTMLInputElement, files: readonly File[]): void {
  input.files = dataOf(files).files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

export function press(target: EventTarget, key: string): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

function setUserActivation(isActive: boolean): void {
  Object.defineProperty(navigator, "userActivation", { value: { isActive }, configurable: true });
}

export function withBlockedDialogs(run: () => void): void {
  setUserActivation(false);
  try {
    run();
  } finally {
    setUserActivation(true);
  }
}

export function nativeDialogs(input: HTMLInputElement): { opened: number } {
  const dialogs = { opened: 0 };
  setUserActivation(true);
  input.addEventListener("click", (event) => {
    event.preventDefault();
    dialogs.opened += 1;
  });
  return dialogs;
}

export function errorsOfThePage(): unknown[] {
  const errors: unknown[] = [];
  window.addEventListener(
    "error",
    (event) => {
      event.preventDefault();
      errors.push(event.error);
    },
    { once: true },
  );
  return errors;
}

export type Picker = (options: unknown) => Promise<unknown>;

export async function withPicker(
  picker: Picker | undefined,
  run: () => Promise<void>,
): Promise<void> {
  const own = Object.getOwnPropertyDescriptor(window, "showOpenFilePicker");
  Object.defineProperty(window, "showOpenFilePicker", { value: picker, configurable: true });
  try {
    await run();
  } finally {
    if (own === undefined) Reflect.deleteProperty(window, "showOpenFilePicker");
    else Object.defineProperty(window, "showOpenFilePicker", own);
  }
}

export function filesOnRequest() {
  const waiting: { arrive: (files: File[]) => void; fail: (error: unknown) => void }[] = [];
  return {
    waiting,
    getFilesFromEvent: () =>
      new Promise<File[]>((arrive, fail) => {
        waiting.push({ arrive, fail });
      }),
  };
}

export type FileTree = { [name: string]: File | FileTree };

export function entryOf(name: string, node: File | FileTree, parent = ""): FileSystemEntry {
  const fullPath = `${parent}/${name}`;
  if (node instanceof File) {
    return {
      isFile: true,
      isDirectory: false,
      name,
      fullPath,
      file: (give: (file: File) => void) => give(node),
    } as unknown as FileSystemEntry;
  }
  const batches = Object.entries(node).map(([child, under]) => [entryOf(child, under, fullPath)]);
  return {
    isFile: false,
    isDirectory: true,
    name,
    fullPath,
    createReader: () => ({
      readEntries: (give: (entries: FileSystemEntry[]) => void) => give(batches.shift() ?? []),
    }),
  } as unknown as FileSystemEntry;
}

type DroppedItem = {
  file: File | null;
  entry?: FileSystemEntry;
  handle?: FileSystemHandle | null;
};

export function dropOf(items: readonly DroppedItem[]): Event {
  const dataTransfer = {
    types: ["Files"],
    items: items.map(({ file, entry, handle }) => ({
      kind: "file",
      getAsFile: () => file,
      webkitGetAsEntry: () => entry ?? null,
      ...(handle === undefined ? {} : { getAsFileSystemHandle: async () => handle }),
    })),
  };
  return Object.assign(new Event("drop", { bubbles: true, cancelable: true }), { dataTransfer });
}

type Named = { readonly name: string };
type Rejections = readonly { readonly file: Named }[];

const names = (files: readonly Named[]) => files.map(({ name }) => name).join("+");
const rejected = (rejections: Rejections) => names(rejections.map(({ file }) => file));

export function recorded(calls: string[]) {
  return {
    onDropAny: (files: readonly Named[], rejections: Rejections) => {
      calls.push(`any ${names(files)}/${rejected(rejections)}`);
    },
    onDrop: (files: readonly Named[]) => void calls.push(`drop ${names(files)}`),
    onReject: (rejections: Rejections) => void calls.push(`reject ${rejected(rejections)}`),
    onDragEnter: () => void calls.push("enter"),
    onDragLeave: () => void calls.push("leave"),
    onFileDialogOpen: () => void calls.push("open"),
    onFileDialogCancel: () => void calls.push("cancel"),
  };
}
