import { expect, onTestFinished } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { nextTask } from "#/spec/scroll.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { FileDialogOptions } from "#/src/index.ts";

function file(name: string): File {
  return new File([name], name);
}

function listOf(...names: string[]): FileList {
  const transfer = new DataTransfer();
  for (const name of names) transfer.items.add(file(name));
  return transfer.files;
}

function namesIn(files: Iterable<File> | null): string[] | null {
  return files && [...files].map(({ name }) => name);
}

function inputsOnPage(): HTMLInputElement[] {
  return [...document.querySelectorAll<HTMLInputElement>("input[type=file]")];
}

function pick(input: HTMLInputElement, ...names: string[]): void {
  input.files = listOf(...names);
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function dialog(env: PrimitiveBrowserEnv, options: FileDialogOptions = {}) {
  const asked: HTMLInputElement[] = [];
  onTestFinished(
    env.replaced(HTMLInputElement.prototype, "click", function (this: HTMLInputElement) {
      asked.push(this);
    }),
  );
  const calls: unknown[] = [];
  const { files, open, reset } = env.mount(() =>
    env.library.createFileDialog({
      onChange: (next) => calls.push(namesIn(next)),
      onCancel: () => calls.push("cancel"),
      ...options,
    }),
  );
  const shown = async () => {
    await nextTask();
    env.flush();
    return namesIn(files());
  };
  return { asked, calls, files, open, reset, shown };
}

export const createFileDialogSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createFileDialog.open.defaults",
      says: "asks for any files, more than one, with a hidden file input on the page, and has no files until the user picks",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { asked, open, shown } = dialog(env);
        expect(await shown()).toBeNull();
        open();
        const [input] = asked;
        expect(asked).toEqual(inputsOnPage());
        expect(input.checkVisibility()).toBe(false);
        expect({
          type: input.type,
          multiple: input.multiple,
          accept: input.accept,
          capture: input.getAttribute("capture"),
          directory: input.webkitdirectory,
        }).toEqual({
          type: "file",
          multiple: true,
          accept: "*",
          capture: null,
          directory: false,
        });
      },
    },
    {
      id: "createFileDialog.open.options",
      says: "asks with multiple, accept, capture and directory as they are when the dialog opens",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [photos, setPhotos] = env.createSignal(false);
        const { asked, open } = dialog(env, {
          multiple: () => !photos(),
          accept: () => (photos() ? "image/*" : undefined),
          capture: () => (photos() ? "environment" : undefined),
          directory: photos,
        });
        open();
        setPhotos(true);
        env.flush();
        open();
        expect(
          asked.map((input) => [
            input.multiple,
            input.accept,
            input.getAttribute("capture"),
            input.webkitdirectory,
          ]),
        ).toEqual([
          [true, "*", null, false],
          [false, "image/*", "environment", true],
        ]);
      },
    },
    {
      id: "createFileDialog.open.one-input",
      says: "keeps one file input on the page, there before the first open, and asks with a new one each time, so the same files can be picked again",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { asked, calls, open } = dialog(env);
        const before = inputsOnPage();
        expect(before).toHaveLength(1);
        for (const _ of [1, 2]) {
          open();
          pick(asked[asked.length - 1], "a.txt");
        }
        expect(inputsOnPage()).toEqual([asked[1]]);
        expect(new Set([...before, ...asked]).size).toBe(3);
        expect(calls).toEqual([["a.txt"], ["a.txt"]]);
      },
    },
    {
      id: "createFileDialog.pick.files",
      says: "holds the files the user picked and calls onChange with them, and a later pick replaces them",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { asked, calls, open, shown } = dialog(env);
        open();
        pick(asked[0], "a.txt", "b.txt");
        expect(await shown()).toEqual(["a.txt", "b.txt"]);
        open();
        expect(await shown()).toEqual(["a.txt", "b.txt"]);
        pick(asked[1], "c.txt");
        expect(await shown()).toEqual(["c.txt"]);
        expect(calls).toEqual([["a.txt", "b.txt"], ["c.txt"]]);
      },
    },
    {
      id: "createFileDialog.pick.input-on-the-page",
      says: "takes files put into its input without an open, as a browser test does",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, shown } = dialog(env);
        pick(inputsOnPage()[0], "a.txt");
        expect([await shown(), calls]).toEqual([["a.txt"], [["a.txt"]]]);
      },
    },
    {
      id: "createFileDialog.pick.earlier-dialog",
      says: "counts a pick in a dialog that was open when a second one was asked for",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { asked, calls, open, shown } = dialog(env);
        open();
        open();
        pick(asked[0], "a.txt");
        asked[1].dispatchEvent(new Event("cancel", { bubbles: true }));
        expect([await shown(), calls]).toEqual([["a.txt"], [["a.txt"], "cancel"]]);
      },
    },
    {
      id: "createFileDialog.pick.latest-callback",
      says: "calls the callback that is set when the user picks",
      status: "holds",
      env: "browser",
      check: (env) => {
        const calls: string[] = [];
        const options: FileDialogOptions = { onChange: () => calls.push("first") };
        const { open } = env.mount(() => env.library.createFileDialog(options));
        onTestFinished(env.replaced(HTMLInputElement.prototype, "click", () => undefined));
        open();
        options.onChange = () => calls.push("second");
        pick(inputsOnPage()[0], "a.txt");
        expect(calls).toEqual(["second"]);
      },
    },
    {
      id: "createFileDialog.cancel.keeps-files",
      says: "calls onCancel when the user closes the dialog, and keeps the files",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { asked, calls, open, shown } = dialog(env);
        open();
        pick(asked[0], "a.txt");
        open();
        asked[1].dispatchEvent(new Event("cancel", { bubbles: true }));
        expect([await shown(), calls]).toEqual([["a.txt"], [["a.txt"], "cancel"]]);
      },
    },
    {
      id: "createFileDialog.reset.clears",
      says: "has no files after a reset and calls onChange with null, each time",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { asked, calls, open, reset, shown } = dialog(env);
        open();
        pick(asked[0], "a.txt");
        reset();
        expect(await shown()).toBeNull();
        reset();
        expect(calls).toEqual([["a.txt"], null, null]);
      },
    },
    {
      id: "createFileDialog.reset.on-open",
      says: "clears the files as a reset does before the dialog opens, where resetOnOpen reads true then",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [resetOnOpen, setResetOnOpen] = env.createSignal(false);
        const { asked, calls, open, shown } = dialog(env, { resetOnOpen });
        open();
        pick(asked[0], "a.txt");
        open();
        expect(await shown()).toEqual(["a.txt"]);
        setResetOnOpen(true);
        env.flush();
        open();
        expect(await shown()).toBeNull();
        expect([asked.length, calls]).toEqual([3, [["a.txt"], null]]);
      },
    },
    {
      id: "createFileDialog.initial.files",
      says: "starts with initialFiles, a list or an array, an empty one among them, and calls no onChange for them",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const list = listOf("a.txt");
        for (const [initialFiles, expected] of [
          [list, ["a.txt"]],
          [
            [file("b.txt"), file("c.txt")],
            ["b.txt", "c.txt"],
          ],
          [[], []],
          [undefined, null],
        ] as const) {
          const { calls, files, shown } = dialog(env, { initialFiles });
          expect([await shown(), calls]).toEqual([expected, []]);
          if (initialFiles === list) expect(files()).toBe(list);
        }
      },
    },
    {
      id: "createFileDialog.initial.read-once",
      says: "ignores a change of initialFiles",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [initialFiles, setInitialFiles] = env.createSignal([file("a.txt")]);
        const { shown } = dialog(env, { initialFiles });
        setInitialFiles([file("b.txt")]);
        expect(await shown()).toEqual(["a.txt"]);
      },
    },
    {
      id: "createFileDialog.lifecycle.dispose",
      says: "takes its input off the page once its owner is disposed, opens nothing, and calls nothing for a dialog still open",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { asked, calls, open, reset } = dialog(env);
        open();
        open();
        env.unmount();
        expect(inputsOnPage()).toEqual([]);
        pick(asked[0], "a.txt");
        asked[1].dispatchEvent(new Event("cancel", { bubbles: true }));
        open();
        reset();
        expect([asked.length, calls, inputsOnPage()]).toEqual([2, [], []]);
      },
    },
    {
      id: "createFileDialog.server.no-files",
      says: "has no files on the server, whatever initialFiles are given, where open and reset do nothing, and reads no browser global there",
      status: "holds",
      env: "server",
      check: (env) => {
        const calls: unknown[] = [];
        const { touched, seen } = readOnTheServer(env, (see) => {
          for (const initialFiles of [undefined, [], [new File(["test"], "test.txt")]]) {
            const { files, open, reset } = env.library.createFileDialog({
              initialFiles,
              onChange: (next) => calls.push(next),
            });
            open();
            reset();
            see(files());
          }
        });
        expect([touched, seen, calls]).toEqual([[], [null, null, null], []]);
      },
    },
  ],
};
