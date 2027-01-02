import { expect, vi } from "vite-plus/test";
import { soon } from "#/spec/fixtures.ts";
import { onDropzone, onFullScreen, settledEvents, type Zone } from "#/spec/dropzone-actions.ts";
import type { DropzoneEntry } from "#/spec/dropzone-reference.ts";
import {
  dataOf,
  drag,
  filesOnRequest,
  nativeDialogs,
  paste,
  pick,
  type Picker,
  png,
  press,
  textData,
  withPicker,
} from "../../../tests/support/file-events.ts";

const pdf = new File(["x"], "a.pdf", { type: "application/pdf" });

const over = vi.fn();
const late = filesOnRequest();
const opener: { open?: () => void } = {};
const coverOpener: { open?: () => void } = {};

async function heardAround({ root }: Zone, run: () => void): Promise<string[]> {
  const heard: string[] = [];
  const listen = (event: Event) => heard.push(event.type);
  const parent = root.parentElement;
  for (const type of ["dragenter", "drop"]) parent?.addEventListener(type, listen);
  run();
  await settledEvents();
  for (const type of ["dragenter", "drop"]) parent?.removeEventListener(type, listen);
  return heard;
}

async function ignoresEveryWayIn(zone: Zone, open: (() => void) | undefined): Promise<void> {
  const { root, input, calls, shown } = zone;
  const dialogs = nativeDialogs(input);
  const before = shown();
  drag(root, "dragenter");
  await settledEvents();
  expect(shown(), "while files are over it").toBe(before);
  drag(root, "drop");
  paste(root, dataOf([png()]));
  pick(input, [png()]);
  root.click();
  press(root, "Enter");
  open?.();
  await settledEvents();
  expect([calls, dialogs.opened], "callbacks and dialogs").toEqual([[], 0]);
}

const covers = (root: HTMLElement) => {
  const { opacity, pointerEvents, visibility } = root.style;
  return ![opacity, pointerEvents, visibility].some((value) =>
    ["0", "none", "hidden"].includes(value),
  );
};

const beside = () => document.documentElement;

export const dropzoneDrags: readonly DropzoneEntry[] = [
  onDropzone({
    id: "Dropzone.drag.accept",
    says: "files that can pass show accept while they are over it, and idle once they leave or are dropped",
    about: "prop accept",
    given: { accept: ["image/*"] },
    act: async ({ root, shown }) => {
      expect(shown(), "before").toBe("idle");
      for (const end of ["dragleave", "drop"] as const) {
        drag(root, "dragenter");
        await settledEvents();
        expect(shown(), "while over").toBe("accept");
        drag(root, end);
        await settledEvents();
        expect(shown(), `after ${end}`).toBe("idle");
      }
    },
  }),
  onDropzone({
    id: "Dropzone.drag.reject",
    says: "files of a type that accept does not take, or more files than maxFiles, show reject while they are over it",
    about: "prop maxFiles",
    given: { accept: ["image/*"], maxFiles: 1 },
    act: async ({ root, shown }) => {
      for (const files of [[pdf], [png(), png("b.png")]]) {
        drag(root, "dragenter", files);
        await settledEvents();
        expect(shown()).toBe("reject");
        drag(root, "dragleave", files);
      }
    },
  }),
  onDropzone({
    id: "Dropzone.drag.text",
    says: "dragged text shows idle and calls nothing",
    about: "prop onDragEnter",
    act: async ({ root, shown, calls }) => {
      drag(root, "dragenter", textData());
      await settledEvents();
      expect(shown()).toBe("idle");
      drag(root, "dragleave", textData());
      expect(calls).toEqual([]);
    },
  }),
  onDropzone({
    id: "Dropzone.drag.typeless",
    says: "a dragged file whose type the browser does not give shows accept, for only the drop can tell",
    about: "prop accept",
    given: { accept: ["image/png"] },
    act: async ({ root, shown }) => {
      drag(root, "dragenter", [new File(["x"], "a")]);
      await settledEvents();
      expect(shown()).toBe("accept");
    },
  }),
  onDropzone({
    id: "Dropzone.drag.children",
    says: "a drag that moves between the elements inside keeps what it shows and calls onDragLeave once, when it leaves the root, also when an element it was over is removed",
    about: "prop onDragLeave",
    act: async ({ root, at, shown, calls }) => {
      const removed = at({ part: "inner" }).appendChild(document.createElement("b"));
      drag(root, "dragenter");
      drag(removed, "dragenter");
      drag(root, "dragleave");
      await settledEvents();
      expect([shown(), calls.includes("leave")], "inside").toEqual(["accept", false]);
      removed.remove();
      drag(root, "dragenter");
      drag(root, "dragleave");
      await settledEvents();
      expect([shown(), calls.filter((call) => call === "leave")], "away").toEqual([
        "idle",
        ["leave"],
      ]);
    },
  }),
  onDropzone({
    id: "Dropzone.drag.late-read",
    says: "a drag that leaves before getFilesFromEvent answers shows idle after the answer too",
    about: "prop getFilesFromEvent",
    given: { getFilesFromEvent: late.getFilesFromEvent },
    act: async ({ root, shown }) => {
      late.waiting.length = 0;
      drag(root, "dragenter");
      drag(root, "dragleave");
      late.waiting[0]?.arrive([png()]);
      await settledEvents();
      expect(shown()).toBe("idle");
    },
  }),
  onDropzone({
    id: "Dropzone.drag.callbacks",
    says: "onDragEnter, onDragOver and onDragLeave each run with their event as files come, stay and go",
    about: "prop onDragOver",
    given: { onDragEnter: over, onDragOver: over, onDragLeave: over },
    act: ({ root }) => {
      over.mockClear();
      const events = (["dragenter", "dragover", "dragleave"] as const).map((type) =>
        drag(root, type),
      );
      expect(over.mock.calls).toEqual(events.map((event) => [event]));
      expect(events[1]?.defaultPrevented, "the browser lets it drop").toBe(true);
    },
  }),
  onDropzone({
    id: "Dropzone.drag.off",
    says: "activateOnDrag={false} shows nothing for a drag and takes no drop",
    about: "prop activateOnDrag",
    given: { activateOnDrag: false },
    act: async ({ root, shown, calls }) => {
      drag(root, "dragenter");
      await settledEvents();
      expect(shown()).toBe("idle");
      drag(root, "drop");
      await settledEvents();
      expect(calls).toEqual([]);
    },
  }),
  onDropzone({
    id: "Dropzone.drag.bubbling",
    says: "the elements around it hear its drag events, and hear none with dragEventsBubbling={false}",
    about: "prop dragEventsBubbling",
    act: async (zone) => {
      const dragsIn = () => {
        drag(zone.root, "dragenter");
        drag(zone.root, "drop");
      };
      expect(await heardAround(zone, dragsIn), "by default").toEqual(["dragenter", "drop"]);
      zone.update({ dragEventsBubbling: false });
      expect(await heardAround(zone, dragsIn), "with false").toEqual([]);
    },
  }),
  onDropzone({
    id: "Dropzone.paste.during-drag",
    says: "files pasted while others are dragged over it reach the callbacks and leave what the drag shows",
    about: "prop onDrop",
    act: async ({ root, shown, calls }) => {
      drag(root, "dragenter");
      await settledEvents();
      paste(root, dataOf([png("pasted.png")]));
      await settledEvents();
      expect([shown(), calls.at(-1)]).toEqual(["accept", "drop pasted.png"]);
    },
  }),
  onDropzone({
    id: "Dropzone.document.prevent",
    says: "the browser does not open a file dropped beside it, and opens it with preventDropOnDocument={false}",
    about: "prop preventDropOnDocument",
    act: ({ update }) => {
      const prevented = () =>
        (["dragover", "drop"] as const).map((type) => drag(beside(), type).defaultPrevented);
      expect(prevented(), "by default").toEqual([true, true]);
      update({ preventDropOnDocument: false });
      expect(prevented(), "with false").toEqual([false, false]);
    },
  }),
  onDropzone({
    id: "Dropzone.disabled.ignores",
    says: "disabled ignores a drag, a drop, a paste, a pick, a click, a key and the function of openRef, and is no tab stop",
    about: "prop disabled",
    given: { disabled: true, openRef: (open: () => void) => (opener.open = open) },
    act: async (zone) => {
      expect([zone.root.tabIndex, zone.input.disabled], "tab stop and input").toEqual([-1, true]);
      expect(zone.root.dataset.disabled, "data-disabled").toBe("");
      await ignoresEveryWayIn(zone, opener.open);
    },
  }),
  onDropzone({
    id: "Dropzone.disabled.mid-drag",
    says: "disabled during a drag shows idle at once, and idle again once it is enabled after the drag left",
    about: "prop disabled",
    act: async ({ root, shown, update }) => {
      drag(root, "dragenter");
      await settledEvents();
      expect(shown(), "while over").toBe("accept");
      update({ disabled: true });
      expect(shown(), "disabled").toBe("idle");
      drag(root, "dragleave");
      update({ disabled: undefined });
      expect(shown(), "enabled").toBe("idle");
    },
  }),
  onDropzone({
    id: "Dropzone.loading.ignores",
    says: "loading covers it with a LoadingOverlay and takes files in no way, and the overlay goes with it",
    about: "prop loading",
    given: { loading: true, openRef: (open: () => void) => (opener.open = open) },
    act: async (zone) => {
      const overlays = () => zone.all({ of: "LoadingOverlay", part: "root" }).length;
      expect([overlays(), zone.root.dataset.loading], "loading").toEqual([1, ""]);
      await ignoresEveryWayIn(zone, opener.open);
      zone.update({ loading: false });
      await soon(() => expect(overlays(), "loading={false}").toBe(0));
      expect(zone.root.dataset.loading, "data-loading").toBeUndefined();
    },
  }),
  onDropzone({
    id: "Dropzone.progress.ignores",
    says: "with a progress, 0 too, it is uploading and takes files in no way, and it is idle again without one",
    about: "prop progress",
    given: { progress: 0, openRef: (open: () => void) => (opener.open = open) },
    act: async (zone) => {
      expect(zone.shown(), "at 0").toBe("uploading");
      await ignoresEveryWayIn(zone, opener.open);
      zone.update({ progress: undefined });
      expect(zone.shown(), "without").toBe("idle");
    },
  }),
  onDropzone({
    id: "Dropzone.dialog.click",
    says: "a click opens the file dialog, and none with activateOnClick={false}",
    about: "prop activateOnClick",
    act: ({ root, input, update }) => {
      const dialogs = nativeDialogs(input);
      expect(root.dataset.activateOnClick, "data-activate-on-click").toBe("");
      root.click();
      expect(dialogs.opened, "by default").toBe(1);
      update({ activateOnClick: false });
      expect(root.dataset.activateOnClick, "with false").toBeUndefined();
      root.click();
      expect(dialogs.opened, "with false").toBe(1);
    },
  }),
  onDropzone({
    id: "Dropzone.dialog.keyboard",
    says: "it is a tab stop on which Enter and Space open the file dialog, and with activateOnKeyboard={false} it is neither",
    about: "prop activateOnKeyboard",
    act: ({ root, input, update }) => {
      const dialogs = nativeDialogs(input);
      expect(root.tabIndex, "tab stop").toBe(0);
      expect(press(root, "Enter").defaultPrevented, "the page keeps Enter").toBe(true);
      press(root, " ");
      expect(dialogs.opened, "Enter and Space").toBe(2);
      update({ activateOnKeyboard: false });
      expect(root.tabIndex, "tab stop with false").toBe(-1);
      press(root, "Enter");
      expect(dialogs.opened, "with false").toBe(2);
    },
  }),
  onDropzone({
    id: "Dropzone.dialog.keyboard-inside",
    says: "Enter on an element inside opens no dialog",
    about: "prop activateOnKeyboard",
    act: ({ at, input }) => {
      const dialogs = nativeDialogs(input);
      const button = at({ part: "inner" }).appendChild(document.createElement("button"));
      press(button, "Enter");
      button.remove();
      expect(dialogs.opened).toBe(0);
    },
  }),
  onDropzone({
    id: "Dropzone.dialog.open-ref",
    says: "openRef gets a function that opens the file dialog, also with activateOnClick={false}",
    about: "prop openRef",
    given: { activateOnClick: false, openRef: (open: () => void) => (opener.open = open) },
    act: ({ input }) => {
      const dialogs = nativeDialogs(input);
      opener.open?.();
      expect(dialogs.opened).toBe(1);
    },
  }),
  onDropzone({
    id: "Dropzone.dialog.pick",
    says: "picked files go through the rules and callbacks as dropped ones do",
    about: "prop onDrop",
    given: { accept: ["image/png"] },
    act: async ({ root, input, calls }) => {
      nativeDialogs(input);
      root.click();
      pick(input, [png(), pdf]);
      await settledEvents();
      expect(calls).toEqual(["open", "any a.png/a.pdf", "reject a.pdf", "drop a.png"]);
    },
  }),
  onDropzone({
    id: "Dropzone.dialog.pick-again",
    says: "the same file can be picked again, for each opening empties the input",
    about: "prop onDrop",
    act: async ({ root, input, calls }) => {
      nativeDialogs(input);
      root.click();
      pick(input, [png()]);
      await settledEvents();
      root.click();
      expect(input.files, "files of the input").toHaveLength(0);
      pick(input, [png()]);
      await settledEvents();
      expect(calls.filter((call) => call === "drop a.png")).toHaveLength(2);
    },
  }),
  ...(["onFileDialogOpen", "onFileDialogCancel"] as const).map((name) =>
    onDropzone({
      id: `Dropzone.dialog.${name}`,
      says: `${name} runs once as the file dialog ${name === "onFileDialogOpen" ? "opens" : "closes with no file"}`,
      about: `prop ${name}`,
      act: ({ root, input, calls }) => {
        nativeDialogs(input);
        root.click();
        expect(calls, "opened").toEqual(["open"]);
        input.dispatchEvent(new Event("cancel", { bubbles: true }));
        input.dispatchEvent(new Event("cancel", { bubbles: true }));
        expect(calls, "closed").toEqual(["open", "cancel"]);
      },
    }),
  ),
  onDropzone({
    id: "Dropzone.drop.dialog-open",
    says: "while the file dialog is open a drag shows nothing and a drop calls nothing",
    about: "prop onFileDialogOpen",
    act: async ({ root, input, shown, calls }) => {
      nativeDialogs(input);
      root.click();
      drag(root, "dragenter");
      await settledEvents();
      expect(shown()).toBe("idle");
      drag(root, "drop");
      await settledEvents();
      expect(calls).toEqual(["open"]);
    },
  }),
  onDropzone({
    id: "Dropzone.dialog.file-system",
    says: "useFsAccessApi opens showOpenFilePicker with multiple and the types of accept, and its files go through the rules",
    about: "prop useFsAccessApi",
    given: { useFsAccessApi: true, multiple: false, accept: { "image/png": [".png"] } },
    act: async ({ root, input, calls }) => {
      const dialogs = nativeDialogs(input);
      const picker = vi.fn<Picker>(async () => [{ kind: "file", getFile: async () => png() }]);
      await withPicker(picker, async () => {
        root.click();
        await settledEvents();
      });
      expect(picker.mock.calls).toEqual([
        [{ multiple: false, types: [{ description: ".png", accept: { "image/png": [".png"] } }] }],
      ]);
      expect([calls, dialogs.opened]).toEqual([["open", "any a.png/", "drop a.png"], 0]);
    },
  }),
  onDropzone({
    id: "Dropzone.dialog.file-system-refused",
    says: "where the browser refuses showOpenFilePicker the input's dialog opens in its place",
    about: "prop useFsAccessApi",
    given: { useFsAccessApi: true },
    act: async ({ root, input, calls }) => {
      const dialogs = nativeDialogs(input);
      const refuses = async () => {
        throw new DOMException("no", "NotAllowedError");
      };
      await withPicker(refuses, async () => {
        root.click();
        await settledEvents();
      });
      expect([calls, dialogs.opened]).toEqual([["open"], 1]);
    },
  }),
  onFullScreen({
    id: "Dropzone.full-screen.show",
    says: "Dropzone.FullScreen covers the window while files are dragged over the page, from the first element they reach to the last they leave",
    about: "export DropzoneFullScreen",
    act: async ({ root, zone }) => {
      expect(covers(root), "before").toBe(false);
      drag(beside(), "dragenter");
      await settledEvents();
      expect(covers(root), "over the page").toBe(true);
      const { left, top, width, height } = root.getBoundingClientRect();
      expect([left, top, width, height], "its box").toEqual([
        0,
        0,
        document.documentElement.clientWidth,
        window.innerHeight,
      ]);
      drag(zone, "dragenter");
      drag(beside(), "dragleave");
      await settledEvents();
      expect(covers(root), "over its own dropzone").toBe(true);
      drag(zone, "dragleave");
      await settledEvents();
      expect(covers(root), "away").toBe(false);
    },
  }),
  onFullScreen({
    id: "Dropzone.full-screen.drop",
    says: "a drop on Dropzone.FullScreen goes to its callbacks and hides it, and so does a drop beside it, which calls nothing",
    about: "prop onDrop",
    given: { accept: ["image/png"] },
    act: async ({ root, zone, calls }) => {
      drag(beside(), "dragenter");
      drag(zone, "drop", [png(), pdf]);
      await settledEvents();
      expect(calls, "on it").toEqual(["any a.png/a.pdf", "reject a.pdf", "drop a.png"]);
      expect(covers(root), "after the drop").toBe(false);
      calls.length = 0;
      drag(beside(), "dragenter");
      drag(beside(), "drop");
      await settledEvents();
      expect([covers(root), calls], "beside it").toEqual([false, []]);
    },
  }),
  onFullScreen({
    id: "Dropzone.full-screen.text",
    says: "dragged text does not show Dropzone.FullScreen, and files that come after it do",
    about: "export DropzoneFullScreen",
    act: async ({ root }) => {
      drag(beside(), "dragenter", textData());
      await settledEvents();
      expect(covers(root), "text").toBe(false);
      drag(beside(), "dragleave", textData());
      drag(beside(), "dragenter");
      await settledEvents();
      expect(covers(root), "files").toBe(true);
    },
  }),
  onFullScreen({
    id: "Dropzone.full-screen.active",
    says: "active={false} never shows Dropzone.FullScreen, and hides it at once during a drag",
    about: "prop active",
    act: async ({ root, update }) => {
      drag(beside(), "dragenter");
      await settledEvents();
      expect(covers(root), "active by default").toBe(true);
      update({ active: false });
      expect(covers(root), "turned off during the drag").toBe(false);
      drag(beside(), "dragenter");
      await settledEvents();
      expect(covers(root), "a drag while off").toBe(false);
    },
  }),
  onFullScreen({
    id: "Dropzone.full-screen.no-click",
    says: "a press on Dropzone.FullScreen opens no file dialog, and one with activateOnClick does",
    about: "prop activateOnClick",
    given: { openRef: (open: () => void) => (coverOpener.open = open) },
    act: ({ zone, input, update }) => {
      const dialogs = nativeDialogs(input);
      zone.click();
      expect(dialogs.opened, "by default").toBe(0);
      update({ activateOnClick: true });
      zone.click();
      expect(dialogs.opened, "with activateOnClick").toBe(1);
      input.dispatchEvent(new Event("cancel"));
      coverOpener.open?.();
      expect(dialogs.opened, "openRef").toBe(2);
    },
  }),
];
