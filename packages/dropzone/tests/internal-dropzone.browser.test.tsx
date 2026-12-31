import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import {
  dataOf,
  drag,
  errorsOfThePage,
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
import { settled, unmount, zoneWith } from "#/tests/support/harness.tsx";

const text = new File(["x"], "a.txt", { type: "text/plain" });

test("a drop calls onDropAny, then onReject, then onDrop, each with its own files", async () => {
  const { root, calls } = zoneWith({ accept: ["image/png"] });
  const dropped = drag(root, "drop", [png(), text]);
  await settled();
  expect(calls).toEqual(["any a.png/a.txt", "reject a.txt", "drop a.png"]);
  expect(dropped.defaultPrevented).toBe(true);
});

test("a drop with none to reject does not call onReject, and one with none to take does not call onDrop", async () => {
  const { root, calls } = zoneWith({ accept: ["image/png"] });
  drag(root, "drop");
  await settled();
  drag(root, "drop", [text]);
  await settled();
  expect(calls).toEqual(["any a.png/", "drop a.png", "any /a.txt", "reject a.txt"]);
});

test("dragged and dropped text shows nothing and calls nothing", async () => {
  const { root, controller, calls } = zoneWith();
  drag(root, "dragenter", textData());
  await settled();
  expect(controller.shown()).toBe("idle");
  drag(root, "drop", textData());
  await settled();
  expect(calls).toEqual([]);
});

test("a drag shows accept or reject while it is over, and idle after it leaves or drops", async () => {
  const { root, controller } = zoneWith({ accept: ["image/*"] });
  drag(root, "dragenter");
  await settled();
  expect(controller.shown()).toBe("accept");
  drag(root, "dragleave");
  await settled();
  expect(controller.shown()).toBe("idle");
  drag(root, "dragenter", [text]);
  await settled();
  expect(controller.shown()).toBe("reject");
  drag(root, "drop", [text]);
  await settled();
  expect(controller.shown()).toBe("idle");
});

test("a drag that moves between the elements inside keeps the state and leaves once, also when one of them is removed", async () => {
  const { root, child, controller, calls } = zoneWith();
  drag(root, "dragenter");
  drag(child, "dragenter");
  drag(root, "dragleave");
  await settled();
  expect([controller.shown(), calls]).toEqual(["accept", ["enter", "enter"]]);
  child.hidden = true;
  const removed = document.createElement("b");
  root.append(removed);
  drag(removed, "dragenter");
  drag(child, "dragleave");
  removed.remove();
  drag(root, "dragenter");
  drag(root, "dragleave");
  await settled();
  expect(controller.shown()).toBe("idle");
  expect(calls.filter((call) => call === "leave")).toEqual(["leave"]);
});

test("onDragOver runs for files alone and the drag shows a copy", () => {
  const over = vi.fn();
  const { root } = zoneWith({ onDragOver: over });
  const event = drag(root, "dragover");
  drag(root, "dragover", textData());
  expect(over).toHaveBeenCalledOnce();
  expect(over.mock.calls[0]?.[0]).toBe(event);
  const shows = vi.fn();
  const moving = new DragEvent("dragover", { bubbles: true, cancelable: true });
  const data = {
    types: ["Files"],
    items: [],
    set dropEffect(effect: string) {
      shows(effect);
    },
  };
  root.dispatchEvent(Object.defineProperty(moving, "dataTransfer", { value: data }));
  expect(shows.mock.calls).toEqual([["copy"]]);
  expect(event.defaultPrevented).toBe(true);
});

test("a parent hears drag events, and none with dragEventsBubbling false", () => {
  const heard: string[] = [];
  const listen = (event: Event) => heard.push(event.type);
  document.body.addEventListener("dragenter", listen);
  document.body.addEventListener("drop", listen);
  const bubbling = zoneWith();
  drag(bubbling.root, "dragenter");
  drag(bubbling.root, "drop");
  expect(heard).toEqual(["dragenter", "drop"]);
  const kept = zoneWith({ dragEventsBubbling: false });
  drag(kept.root, "dragenter");
  drag(kept.root, "drop");
  document.body.removeEventListener("dragenter", listen);
  document.body.removeEventListener("drop", listen);
  expect(heard).toEqual(["dragenter", "drop"]);
});

test("a file dropped beside it does not open in the page, unless preventDropOnDocument is false", () => {
  const [prevents, setPrevents] = createSignal(true);
  zoneWith({
    get preventDropOnDocument() {
      return prevents();
    },
  });
  expect(drag(document.body, "dragover").defaultPrevented).toBe(true);
  expect(drag(document.body, "drop").defaultPrevented).toBe(true);
  setPrevents(false);
  flush();
  expect(drag(document.body, "drop").defaultPrevented).toBe(false);
  setPrevents(true);
  flush();
  unmount();
  expect(drag(document.body, "dragover").defaultPrevented).toBe(false);
  expect(drag(document.body, "drop").defaultPrevented).toBe(false);
});

test("a drag over it is claimed only while it takes drags", async () => {
  const events = ["dragenter", "dragover", "dragleave", "drop"] as const;
  const claims = (root: HTMLElement) => events.map((type) => drag(root, type).defaultPrevented);
  const onDragOver = vi.fn();
  const taking = zoneWith({ preventDropOnDocument: false });
  expect(claims(taking.root)).toEqual([true, true, true, true]);
  const idle = zoneWith({ preventDropOnDocument: false, activateOnDrag: false, onDragOver });
  expect(claims(idle.root)).toEqual([false, false, false, false]);
  await settled();
  expect([idle.calls, onDragOver.mock.calls]).toEqual([[], []]);
});

test("files that go down beside it end the drag it shows", async () => {
  const { root, controller } = zoneWith();
  drag(root, "dragenter");
  await settled();
  expect(controller.shown()).toBe("accept");
  drag(document.body, "drop");
  flush();
  expect(controller.shown()).toBe("idle");
});

test("it works with no handler given", async () => {
  const none = {
    onDrop: undefined,
    onDropAny: undefined,
    onReject: undefined,
    onDragEnter: undefined,
    onDragLeave: undefined,
    onFileDialogOpen: undefined,
    onFileDialogCancel: undefined,
  };
  const errors = errorsOfThePage();
  const { root, input, controller } = zoneWith({ ...none, accept: ["image/png"] });
  nativeDialogs(input);
  for (const type of ["dragenter", "dragover", "dragleave", "drop"] as const) drag(root, type);
  drag(root, "drop", [text]);
  controller.open();
  input.dispatchEvent(new Event("cancel", { bubbles: true }));
  await settled();
  expect(errors).toEqual([]);
});

test("with activateOnDrag false a drag and a drop do nothing, and a paste still counts", async () => {
  const { root, controller, calls } = zoneWith({ activateOnDrag: false });
  drag(root, "dragenter");
  await settled();
  expect(controller.shown()).toBe("idle");
  drag(root, "drop");
  paste(root, dataOf([png("pasted.png")]));
  await settled();
  expect(calls).toEqual(["any pasted.png/", "drop pasted.png"]);
});

test("a pasted file is taken and pasted text is left alone", async () => {
  const { root, calls } = zoneWith();
  expect(paste(root, textData()).defaultPrevented).toBe(false);
  expect(paste(root, dataOf([png()])).defaultPrevented).toBe(true);
  await settled();
  expect(calls).toEqual(["any a.png/", "drop a.png"]);
});

test("a click, Enter and Space open the file dialog once each, and no key pressed on an element inside does", () => {
  const { root, child, input, calls } = zoneWith();
  const dialogs = nativeDialogs(input);
  child.click();
  expect(press(root, "Enter").defaultPrevented).toBe(true);
  expect(press(root, " ").defaultPrevented).toBe(true);
  expect(press(root, "a").defaultPrevented).toBe(false);
  press(child, "Enter");
  expect(dialogs.opened).toBe(3);
  expect(calls).toEqual(["open", "open", "open"]);
});

test("activateOnClick and activateOnKeyboard false leave open() alone to open the dialog", () => {
  const { root, input, controller } = zoneWith({
    activateOnClick: false,
    activateOnKeyboard: false,
  });
  const dialogs = nativeDialogs(input);
  root.click();
  press(root, "Enter");
  expect(dialogs.opened).toBe(0);
  controller.open();
  expect(dialogs.opened).toBe(1);
});

test("picked files go through the rules, and the same file can be picked again", async () => {
  const { input, controller, calls } = zoneWith({ accept: ["image/png"] });
  nativeDialogs(input);
  controller.open();
  pick(input, [png(), text]);
  await settled();
  controller.open();
  expect(input.files).toHaveLength(0);
  pick(input, [png()]);
  await settled();
  expect(calls).toEqual([
    "open",
    "any a.png/a.txt",
    "reject a.txt",
    "drop a.png",
    "open",
    "any a.png/",
    "drop a.png",
  ]);
});

test("a dialog closed with no pick calls onFileDialogCancel once", () => {
  const { input, controller, calls } = zoneWith();
  nativeDialogs(input);
  controller.open();
  input.dispatchEvent(new Event("cancel", { bubbles: true }));
  input.dispatchEvent(new Event("cancel", { bubbles: true }));
  expect(calls).toEqual(["open", "cancel"]);
});

test("getFilesFromEvent gives the files, plain ones get a path, and its failure reaches the page and calls nothing", async () => {
  const onDrop = vi.fn();
  const { waiting, getFilesFromEvent } = filesOnRequest();
  const { root, calls } = zoneWith({ getFilesFromEvent, onDrop });
  drag(root, "drop");
  waiting[0]?.arrive([png("custom.png")]);
  await settled();
  expect(onDrop.mock.calls[0]?.[0]).toMatchObject([
    { name: "custom.png", path: "./custom.png", relativePath: "./custom.png" },
  ]);
  calls.length = 0;
  const errors = errorsOfThePage();
  const failure = new Error("unreadable");
  drag(root, "drop");
  waiting[1]?.fail(failure);
  await settled();
  expect([errors, calls]).toEqual([[failure], []]);
});

test("getFilesFromEvent may give dragged items, and a file keeps the path it has", async () => {
  const onDrop = vi.fn();
  const own = Object.assign(png("b.png"), { path: "album/b.png", relativePath: "album/b.png" });
  const data = dataOf([png()]);
  const { root } = zoneWith({
    onDrop,
    getFilesFromEvent: async () => [...Array.from(data.items), own],
  });
  drag(root, "drop");
  await settled();
  expect(onDrop.mock.calls[0]?.[0]).toMatchObject([
    { name: "a.png", path: "./a.png" },
    { name: "b.png", path: "album/b.png", relativePath: "album/b.png" },
  ]);
});

test("the failure of a drag that has ended reaches nobody", async () => {
  const { waiting, getFilesFromEvent } = filesOnRequest();
  const { root } = zoneWith({ getFilesFromEvent });
  const errors = errorsOfThePage();
  drag(root, "dragenter");
  drag(root, "dragleave");
  waiting[0]?.fail("left");
  await settled();
  drag(root, "dragenter");
  unmount();
  waiting[1]?.fail("gone");
  await settled();
  expect(errors).toEqual([]);
});

test("a drag whose getFilesFromEvent fails shows nothing, and the failure reaches the page", async () => {
  const { waiting, getFilesFromEvent } = filesOnRequest();
  const { root, controller } = zoneWith({ getFilesFromEvent });
  const errors = errorsOfThePage();
  drag(root, "dragenter");
  waiting[0]?.fail("unreadable");
  await settled();
  expect([errors, controller.shown()]).toEqual([["unreadable"], "idle"]);
});

test("a drag whose getFilesFromEvent fails leaves a drop still being read to arrive", async () => {
  const onDrop = vi.fn();
  const { waiting, getFilesFromEvent } = filesOnRequest();
  const { root } = zoneWith({ getFilesFromEvent, onDrop });
  const errors = errorsOfThePage();
  drag(root, "drop");
  drag(root, "dragenter");
  waiting[1]?.fail("unreadable");
  await settled();
  waiting[0]?.arrive([png()]);
  await settled();
  expect(errors).toEqual(["unreadable"]);
  expect(onDrop.mock.calls.map(([files]) => files)).toMatchObject([[{ name: "a.png" }]]);
});

test("a dropzone that leaves the page calls nothing for a drop still being read, nor for open()", async () => {
  const { waiting, getFilesFromEvent } = filesOnRequest();
  const { root, input, controller, calls } = zoneWith({ getFilesFromEvent });
  const dialogs = nativeDialogs(input);
  drag(root, "drop");
  unmount();
  waiting[0]?.arrive([png()]);
  await settled();
  controller.open();
  expect([calls, dialogs.opened]).toEqual([[], 0]);
});

test("one that takes no files ignores every way in", async () => {
  const { root, input, controller, calls } = zoneWith({ takesFiles: false });
  const dialogs = nativeDialogs(input);
  drag(root, "dragenter");
  await settled();
  expect(controller.shown()).toBe("idle");
  drag(root, "drop");
  paste(root, dataOf([png()]));
  pick(input, [png()]);
  root.click();
  press(root, "Enter");
  controller.open();
  await settled();
  expect([calls, dialogs.opened]).toEqual([[], 0]);
});

test("useFsAccessApi asks showOpenFilePicker for the accepted types, and its files go through the rules", async () => {
  const picker = vi.fn<Picker>(async () => [
    { kind: "file", getFile: async () => png() },
    { kind: "file", getFile: async () => text },
  ]);
  await withPicker(picker, async () => {
    const { input, controller, calls } = zoneWith({
      useFsAccessApi: true,
      multiple: false,
      accept: { "image/png": [".png"] },
    });
    const dialogs = nativeDialogs(input);
    controller.open();
    await settled();
    expect(picker.mock.calls).toEqual([
      [{ multiple: false, types: [{ description: ".png", accept: { "image/png": [".png"] } }] }],
    ]);
    expect(calls).toEqual(["open", "any a.png/a.txt", "reject a.txt", "drop a.png"]);
    expect(dialogs.opened).toBe(0);
  });
});

test("a picker that fails for another reason cancels, and the failure reaches the page", async () => {
  await withPicker(
    () => Promise.reject("broken"),
    async () => {
      const { input, controller, calls } = zoneWith({ useFsAccessApi: true });
      const dialogs = nativeDialogs(input);
      const errors = errorsOfThePage();
      controller.open();
      await settled();
      expect([calls, errors, dialogs.opened]).toEqual([["open", "cancel"], ["broken"], 0]);
    },
  );
});

test("files picked while it takes none are left", async () => {
  const [takesFiles, setTakesFiles] = createSignal(true);
  const errors = errorsOfThePage();
  await withPicker(
    async () => [{ kind: "file", getFile: async () => png() }],
    async () => {
      const { input, controller, calls } = zoneWith({
        useFsAccessApi: true,
        get takesFiles() {
          return takesFiles();
        },
      });
      nativeDialogs(input);
      controller.open();
      setTakesFiles(false);
      flush();
      await settled();
      expect([calls, errors]).toEqual([["open"], []]);
    },
  );
});

test("useFsAccessApi opens the input's dialog where the browser has no picker", () => {
  const { input, controller } = zoneWith({ useFsAccessApi: true });
  const dialogs = nativeDialogs(input);
  return withPicker(undefined, async () => {
    controller.open();
    expect(dialogs.opened).toBe(1);
  });
});

test.each(["NotAllowedError", "SecurityError"])(
  "a picker the user closes cancels, and one the browser refuses with %s gives way to the input from then on",
  async (refusal) => {
    const failures = ["AbortError", refusal];
    const picker = vi.fn<Picker>(async () => {
      throw new DOMException("no", failures.shift());
    });
    await withPicker(picker, async () => {
      const { input, controller, calls } = zoneWith({ useFsAccessApi: true });
      const dialogs = nativeDialogs(input);
      const errors = errorsOfThePage();
      controller.open();
      await settled();
      expect([calls, errors, dialogs.opened]).toEqual([["open", "cancel"], [], 0]);
      controller.open();
      await settled();
      expect(dialogs.opened).toBe(1);
      controller.open();
      await settled();
      expect([dialogs.opened, picker.mock.calls.length]).toEqual([2, 2]);
    });
  },
);
