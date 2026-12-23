import { flush } from "solid-js";
import { render } from "@solidjs/web";
import { afterEach, beforeEach, expect } from "vite-plus/test";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../../tests/support/solid-diagnostics.ts";
import {
  createDropzone,
  type DropzoneController,
  type DropzoneOptions,
} from "#/src/internal-dropzone.ts";

const diagnostics: { gate?: SolidDiagnosticsGate } = {};
const disposers: (() => void)[] = [];

const defaults: DropzoneOptions = {
  takesFiles: true,
  accept: undefined,
  maxSize: Number.POSITIVE_INFINITY,
  multiple: true,
  maxFiles: undefined,
  validator: undefined,
  activateOnClick: true,
  activateOnDrag: true,
  activateOnKeyboard: true,
  dragEventsBubbling: true,
  preventDropOnDocument: true,
  useFsAccessApi: false,
};

export type Zone = {
  controller: DropzoneController;
  root: HTMLElement;
  child: HTMLElement;
  input: HTMLInputElement;
  calls: string[];
};

function named(files: readonly { name: string }[]): string {
  return files.map(({ name }) => name).join("+");
}

export function onTeardown(dispose: () => void): void {
  disposers.push(dispose);
}

export function unmount(): void {
  for (const dispose of disposers.splice(0).reverse()) dispose();
  flush();
}

export function zoneWith(given: Partial<DropzoneOptions> = {}): Zone {
  const calls: string[] = [];
  const made: Partial<Zone> = {};
  const parent = document.body.appendChild(document.createElement("div"));
  const recording: Partial<DropzoneOptions> = {
    onDropAny: (files, rejections) =>
      calls.push(`any ${named(files)}/${named(rejections.map(({ file }) => file))}`),
    onDrop: (files) => calls.push(`drop ${named(files)}`),
    onReject: (rejections) => calls.push(`reject ${named(rejections.map(({ file }) => file))}`),
    onDragEnter: () => calls.push("enter"),
    onDragLeave: () => calls.push("leave"),
    onFileDialogOpen: () => calls.push("open"),
    onFileDialogCancel: () => calls.push("cancel"),
  };
  const options = Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors({ ...defaults, ...recording }),
      ...Object.getOwnPropertyDescriptors(given),
    },
  ) as DropzoneOptions;
  const dispose = render(() => {
    const controller = createDropzone(options);
    made.controller = controller;
    return (
      <div ref={(element) => (made.root = element)} tabindex="0" {...controller.rootHandlers}>
        <input
          type="file"
          multiple
          hidden
          ref={(element) => {
            made.input = element;
            controller.inputRef(element);
          }}
          {...controller.inputHandlers}
        />
        <span ref={(element) => (made.child = element)}>Drop files here</span>
      </div>
    );
  }, parent);
  onTeardown(() => {
    dispose();
    parent.remove();
  });
  flush();
  return { ...(made as Zone), calls };
}

export function png(name = "a.png"): File {
  return new File(["x"], name, { type: "image/png" });
}

export function dataOf(files: readonly File[]): DataTransfer {
  const data = new DataTransfer();
  for (const file of files) data.items.add(file);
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

export function paste(target: EventTarget, data: DataTransfer): ClipboardEvent {
  const event = new ClipboardEvent("paste", {
    bubbles: true,
    cancelable: true,
    clipboardData: data,
  });
  target.dispatchEvent(event);
  return event;
}

export function pick(input: HTMLInputElement, files: readonly File[]): void {
  input.files = dataOf(files).files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

export async function settled(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  flush();
}

export function nativeDialogs(input: HTMLInputElement): { opened: number } {
  const dialogs = { opened: 0 };
  input.addEventListener("click", (event) => {
    event.preventDefault();
    dialogs.opened += 1;
  });
  return dialogs;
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

beforeEach(() => {
  diagnostics.gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  const { gate } = diagnostics;
  diagnostics.gate = undefined;
  try {
    unmount();
  } finally {
    expect(gate?.finishDescribed() ?? []).toEqual([]);
  }
});
