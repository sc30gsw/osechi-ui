import { createEffect, createMemo, createRoot } from "solid-js";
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

function dialogsAsked({ replaced }: Pick<PrimitiveBrowserEnv, "replaced">): HTMLInputElement[] {
  const asked: HTMLInputElement[] = [];
  onTestFinished(
    replaced(HTMLInputElement.prototype, "click", function (this: HTMLInputElement) {
      asked.push(this);
    }),
  );
  return asked;
}

function loading<T>(): { option: () => () => T; loads: (value: T) => Promise<void> } {
  const answer = Promise.withResolvers<T>();
  return {
    option: () => createMemo(() => answer.promise),
    loads: async (value) => {
      answer.resolve(value);
      await answer.promise;
    },
  };
}

function dialog(env: PrimitiveBrowserEnv, options: () => FileDialogOptions = () => ({})) {
  const asked = dialogsAsked(env);
  const calls: unknown[] = [];
  const { files, open, reset } = env.mount(() =>
    env.library.createFileDialog({
      onChange: (next) => calls.push(namesIn(next)),
      onCancel: () => calls.push("cancel"),
      ...options(),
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
        const { asked, open } = dialog(env, () => ({
          multiple: () => !photos(),
          accept: () => (photos() ? "image/*" : undefined),
          capture: () => (photos() ? "environment" : undefined),
          directory: photos,
        }));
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
      id: "createFileDialog.open.loading",
      says: "opens while an option is still loading and asks with its default, and with its value once it has loaded",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const multiple = loading<boolean>();
        const accept = loading<string>();
        const capture = loading<string>();
        const directory = loading<boolean>();
        const resetOnOpen = loading<boolean>();
        const { asked, calls, open } = dialog(env, () => ({
          multiple: multiple.option(),
          accept: accept.option(),
          capture: capture.option(),
          directory: directory.option(),
          resetOnOpen: resetOnOpen.option(),
        }));
        expect(inputsOnPage()).toHaveLength(1);
        open();
        await multiple.loads(false);
        await accept.loads("image/*");
        await capture.loads("user");
        await directory.loads(true);
        await resetOnOpen.loads(true);
        await nextTask();
        env.flush();
        expect(calls).toEqual([]);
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
          [false, "image/*", "user", true],
        ]);
        expect(calls).toEqual([null]);
      },
    },
    {
      id: "createFileDialog.open.hidden",
      says: "keeps its input hidden on a page whose own CSS shows every input",
      status: "holds",
      env: "browser",
      check: (env) => {
        const style = document.createElement("style");
        style.textContent = "input { display: block }";
        document.head.append(style);
        onTestFinished(() => style.remove());
        const { open } = dialog(env);
        expect(inputsOnPage().map((input) => input.checkVisibility())).toEqual([false]);
        open();
        expect(inputsOnPage().map((input) => input.checkVisibility())).toEqual([false]);
      },
    },
    {
      id: "createFileDialog.open.owner-gone",
      says: "opens nothing and throws nothing when the onChange that resetOnOpen calls disposes the owner",
      status: "holds",
      env: "browser",
      check: (env) => {
        const asked = dialogsAsked(env);
        const { open, dispose } = env.mount(() =>
          createRoot((dispose) => ({
            ...env.library.createFileDialog({ resetOnOpen: true, onChange: () => dispose() }),
            dispose,
          })),
        );
        onTestFinished(() => dispose());
        open();
        expect([asked, inputsOnPage()]).toEqual([[], []]);
      },
    },
    {
      id: "createFileDialog.open.from-an-effect",
      says: "reads its options and callbacks untracked when an effect calls open or reset",
      status: "holds",
      env: "browser",
      check: (env) => {
        const asked = dialogsAsked(env);
        const calls: unknown[] = [];
        const [accept, setAccept] = env.createSignal("image/*");
        const [listening] = env.createSignal(true);
        const [turn, setTurn] = env.createSignal(0);
        env.mount(() => {
          const { open, reset } = env.library.createFileDialog({
            get accept() {
              return accept();
            },
            get onChange() {
              return listening() ? (files: FileList | null) => void calls.push(files) : undefined;
            },
          });
          createEffect(turn, () => {
            open();
            reset();
          });
        });
        env.flush();
        setAccept("text/*");
        env.flush();
        expect(asked.map((input) => input.accept)).toEqual(["image/*"]);
        setTurn(1);
        env.flush();
        expect(asked.map((input) => input.accept)).toEqual(["image/*", "text/*"]);
        expect(calls).toEqual([null, null]);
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
      id: "createFileDialog.pick.answers-once",
      says: "lets go of an answered dialog once the next one opens, and hears nothing more from it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { asked, calls, open } = dialog(env);
        open();
        pick(asked[0], "a.txt");
        open();
        asked[0].dispatchEvent(new Event("cancel", { bubbles: true }));
        asked[1].dispatchEvent(new Event("cancel", { bubbles: true }));
        open();
        pick(asked[1], "b.txt");
        expect(calls).toEqual([["a.txt"], "cancel"]);
      },
    },
    {
      id: "createFileDialog.pick.after-cancel",
      says: "counts a pick that comes after a cancel in the same dialog, as a browser test in Firefox sends it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { asked, calls, open } = dialog(env);
        open();
        asked[0].dispatchEvent(new Event("cancel", { bubbles: true }));
        pick(asked[0], "a.txt");
        expect(calls).toEqual(["cancel", ["a.txt"]]);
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
        const { asked, calls, open, shown } = dialog(env, () => ({ resetOnOpen }));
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
          const { calls, files, shown } = dialog(env, () => ({ initialFiles }));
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
        const { shown } = dialog(env, () => ({ initialFiles }));
        setInitialFiles([file("b.txt")]);
        expect(await shown()).toEqual(["a.txt"]);
      },
    },
    {
      id: "createFileDialog.initial.loading",
      says: "shows initialFiles once they have loaded, and opens meanwhile, where a pick or a reset wins over them",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const answer of ["none", "pick", "reset"] as const) {
          const initialFiles = loading<File[]>();
          const { asked, open, reset, shown } = dialog(env, () => ({
            initialFiles: initialFiles.option(),
          }));
          if (answer !== "none") open();
          if (answer === "pick") pick(asked[0], "picked.txt");
          if (answer === "reset") reset();
          if (answer !== "none") {
            expect(await shown(), answer).toEqual(answer === "pick" ? ["picked.txt"] : null);
          }
          await initialFiles.loads([file("initial.txt")]);
          expect(await shown(), answer).toEqual(
            { none: ["initial.txt"], pick: ["picked.txt"], reset: null }[answer],
          );
          env.unmount();
        }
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
