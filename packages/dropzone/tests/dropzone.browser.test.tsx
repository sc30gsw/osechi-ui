import { OsechiProvider, type OsechiTheme } from "@osechi/core";
import { render } from "@solidjs/web";
import { createSignal, Errored, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { Dropzone, type DropzoneProps } from "#/dist/index.js";
import "#/tests/support/stylesheets.ts";
import {
  dataOf,
  drag,
  nativeDialogs,
  pick,
  png,
  textData,
  withBlockedDialogs,
} from "../../../tests/support/file-events.ts";
import { onTeardown, settled } from "#/tests/support/harness.tsx";

const pdf = new File(["x"], "a.pdf", { type: "application/pdf" });

function shown(given: Partial<DropzoneProps> = {}, theme?: OsechiTheme) {
  const dropped: string[] = [];
  const parent = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <OsechiProvider theme={theme}>
        <Dropzone
          onDrop={(files: File[]) => dropped.push(...files.map(({ name }) => name))}
          accept={["image/png"]}
          {...given}
        >
          <Dropzone.Accept>
            <b>accept</b>
          </Dropzone.Accept>
          <Dropzone.Reject>reject</Dropzone.Reject>
          <Dropzone.Idle>
            <i>idle</i>
          </Dropzone.Idle>
          <Dropzone.Uploading>uploading</Dropzone.Uploading>
          {given.children}
        </Dropzone>
      </OsechiProvider>
    ),
    parent,
  );
  onTeardown(() => {
    dispose();
    parent.remove();
  });
  flush();
  const root = parent.querySelector<HTMLElement>(".osechi-Dropzone-root");
  const input = parent.querySelector("input");
  if (root === null || input === null) throw new Error("The Dropzone rendered no root or input.");
  return { parent, root, input, dropped };
}

test("the overlay of a loading Dropzone has the corners of the root under a theme's scale", () => {
  const { root } = shown({ loading: true }, { scale: 2, radius: { "3xl": "100px" } });
  const overlay = root.querySelector(".osechi-Overlay-root");
  const cornerOf = (element: Element) => getComputedStyle(element).borderTopLeftRadius;
  expect(cornerOf(root)).toBe("64px");
  expect(overlay && cornerOf(overlay)).toBe("64px");
});

test("a Dropzone takes the focus looks of the theme, though its package compiles its own styles", () => {
  const ringOf = (theme: OsechiTheme, focusVisible: boolean) => {
    const { root } = shown({}, theme);
    root.focus({ focusVisible });
    expect(document.activeElement).toBe(root);
    return getComputedStyle(root).outlineStyle;
  };

  expect(ringOf({}, true)).toBe("solid");
  expect(ringOf({}, false)).toBe("none");
  expect(ringOf({ focusRing: "always" }, false)).toBe("solid");
  expect(ringOf({ focusRing: "never" }, true)).toBe("none");
  const { root } = shown({}, { focusClassName: "own-focus" });
  expect(root.classList.contains("own-focus")).toBe(true);
  expect(getComputedStyle(root).outlineWidth, "the library's width").not.toBe("2px");
});

const states = (root: HTMLElement) =>
  ["idle", "accept", "reject", "uploading"].filter((name) => root.hasAttribute(`data-${name}`));

test("a Dropzone shows the part and the mark of what is dragged over it, and gives the drop to onDrop", async () => {
  const { root, dropped } = shown();
  expect([states(root), root.textContent]).toEqual([["idle"], "idle"]);

  drag(root, "dragenter");
  await settled();
  expect([states(root), root.textContent]).toEqual([["accept"], "accept"]);

  drag(root, "dragleave");
  drag(root, "dragenter", [pdf]);
  await settled();
  expect([states(root), root.textContent]).toEqual([["reject"], "reject"]);
  expect(root.querySelector(".osechi-Dropzone-inner span")?.textContent).toBe("reject");

  drag(root, "drop", dataOf([png(), pdf]));
  await settled();
  expect([states(root), dropped]).toEqual([["idle"], ["a.png"]]);
});

test("acceptColor and rejectColor paint the state each is for", async () => {
  const { root } = shown({
    acceptColor: "#00ff00",
    rejectColor: "rgb(255 0 0)",
    variant: "filled",
  });
  root.style.transition = "none";
  const colours: string[] = [];
  for (const files of [[png()], [pdf]]) {
    drag(root, "dragenter", files);
    await settled();
    colours.push(getComputedStyle(root).backgroundColor);
    drag(root, "dragleave", files);
    await settled();
  }
  expect(colours).toEqual(["rgb(0, 255, 0)", "rgb(255, 0, 0)"]);
});

test("the colour of a drag stays under a pointer that rests on the root", async () => {
  const { root } = shown({ acceptColor: "#00ff00", variant: "filled" });
  root.style.transition = "none";
  await userEvent.hover(root);
  drag(root, "dragenter");
  await settled();
  expect(root.matches(":hover")).toBe(true);
  expect(getComputedStyle(root).backgroundColor).toBe("rgb(0, 255, 0)");
  await userEvent.unhover(root);
});

test("a theme's input surface stays the ground of a Dropzone under the pointer, a little nearer to the text", async () => {
  const groundOf = async (theme: OsechiTheme, hovered: boolean) => {
    const { root } = shown({}, theme);
    root.style.transition = "none";
    if (hovered) await userEvent.hover(root);
    expect(root.matches(":hover")).toBe(hovered);
    const { backgroundColor } = getComputedStyle(root);
    if (hovered) await userEvent.unhover(root);
    return backgroundColor;
  };
  const theme = { surfaces: { light: { input: "rgb(0, 200, 0)" } } };
  const plain = await groundOf({}, true);
  const rest = await groundOf(theme, false);
  const under = await groundOf(theme, true);
  expect(rest).toBe("rgb(0, 200, 0)");
  expect(under).not.toBe(rest);
  expect(under).not.toBe(plain);
});

test("a drag turns the dashed line off, and one that passes on the light variant draws a solid line in the accept colour", async () => {
  const lines = [];
  for (const variant of ["light", "filled"] as const) {
    for (const file of [png(), pdf]) {
      const { root } = shown({ acceptColor: "#00ff00", variant });
      root.style.transition = "none";
      drag(root, "dragenter", [file]);
      await settled();
      const { borderTopColor, borderTopStyle, color } = getComputedStyle(root);
      lines.push([variant, file.name, borderTopStyle, borderTopColor === color || borderTopColor]);
    }
  }
  expect(lines).toEqual([
    ["light", "a.png", "solid", true],
    ["light", "a.pdf", "solid", "rgba(0, 0, 0, 0)"],
    ["filled", "a.png", "solid", "rgba(0, 0, 0, 0)"],
    ["filled", "a.pdf", "solid", "rgba(0, 0, 0, 0)"],
  ]);
});

test("a press on the root opens the file dialog after the consumer's own handler, unless that one prevents it", () => {
  const heard: string[] = [];
  const { root, input } = shown({
    onClick: (event) => {
      heard.push("click");
      if (heard.length === 2) event.preventDefault();
    },
  });
  const dialogs = nativeDialogs(input);
  root.click();
  root.click();
  expect([heard.length, dialogs.opened]).toEqual([2, 1]);
});

test("loading covers the Dropzone and takes no files, and the input's attributes are the consumer's", async () => {
  const [covered, setCovered] = createSignal(false);
  const { root, input, dropped } = shown({
    get loading() {
      return covered();
    },
    name: "photos",
    inputProps: { "aria-label": "Photos", required: true },
  });
  expect([input.name, input.ariaLabel, input.required, input.multiple, input.accept]).toEqual([
    "photos",
    "Photos",
    true,
    true,
    "image/png",
  ]);
  expect(root.tabIndex).toBe(0);
  setCovered(true);
  flush();
  await vi.waitFor(() => expect(root.querySelector(".osechi-LoadingOverlay-root")).not.toBeNull());
  expect(root.querySelector<HTMLElement>(".osechi-Dropzone-inner")?.dataset.loading).toBe("");
  expect([input.disabled, root.tabIndex]).toEqual([true, -1]);
  pick(input, [png()]);
  await settled();
  expect(dropped).toEqual([]);
});

test("openRef gives the function that opens the file dialog, and autoFocus focuses the root", () => {
  const opened: { open?: () => void } = {};
  const { root, input } = shown({
    openRef: (open) => (opened.open = open),
    autoFocus: true,
    activateOnClick: false,
  });
  const dialogs = nativeDialogs(input);
  expect(document.activeElement).toBe(root);
  root.click();
  expect(dialogs.opened).toBe(0);
  opened.open?.();
  expect(dialogs.opened).toBe(1);
});

test("openRef can keep the function that opens the file dialog in a signal", () => {
  const [opener, setOpener] = createSignal<() => void>();
  const { input } = shown({ openRef: (open) => setOpener(() => open) });
  const dialogs = nativeDialogs(input);
  opener()?.();
  expect(dialogs.opened).toBe(1);
});

test("a file dialog that the browser blocks leaves the picked files and takes drops", async () => {
  const opened: string[] = [];
  const { root, input, dropped } = shown({ onFileDialogOpen: () => opened.push("open") });
  nativeDialogs(input);
  input.files = dataOf([png()]).files;
  withBlockedDialogs(() => root.click());
  expect(input.files).toHaveLength(1);
  drag(root, "drop", dataOf([png()]));
  await settled();
  expect(opened).toEqual([]);
  expect(dropped).toEqual(["a.png"]);
});

test("text dropped beside the dropzone goes where the user dropped it, and a file does not open", () => {
  const { parent } = shown();
  expect(drag(parent, "drop", textData()).defaultPrevented).toBe(false);
  expect(drag(parent, "drop", dataOf([png()])).defaultPrevented).toBe(true);
});

test("the content takes presses only with enablePointerEvents", () => {
  const inner = (root: HTMLElement) => root.querySelector(".osechi-Dropzone-inner") as HTMLElement;
  expect(getComputedStyle(inner(shown().root)).pointerEvents).toBe("none");
  expect(getComputedStyle(inner(shown({ enablePointerEvents: true }).root)).pointerEvents).toBe(
    "auto",
  );
});

test("autoFocus leaves the focus where the user put it when loading ends", () => {
  const [covered, setCovered] = createSignal(true);
  const { root } = shown({
    autoFocus: true,
    get loading() {
      return covered();
    },
  });
  const field = document.body.appendChild(document.createElement("textarea"));
  onTeardown(() => field.remove());
  field.focus();
  setCovered(false);
  flush();
  expect(root.tabIndex).toBe(0);
  expect(document.activeElement).toBe(field);
});

test("the root keeps the component's own props off the page and takes a radius", () => {
  const { root } = shown({ autoFocus: true, variant: "filled", radius: 7 });
  expect(["autofocus", "variant", "radius"].filter((name) => root.hasAttribute(name))).toEqual([]);
  expect(getComputedStyle(root).borderTopLeftRadius).toBe("7px");
});

test("the input takes several files unless multiple is false", () => {
  expect(shown().input.multiple).toBe(true);
  expect(shown({ multiple: false }).input.multiple).toBe(false);
});

test("a state's part wraps text and a list in a span, and leaves an element as it is", () => {
  const { root } = shown({
    get children() {
      return (
        <>
          <Dropzone.Idle>words</Dropzone.Idle>
          <Dropzone.Idle>
            <em>one</em>
            <em>two</em>
          </Dropzone.Idle>
        </>
      );
    },
  });
  const parents = [...root.querySelectorAll("i, em")].map((mark) => mark.parentElement?.tagName);
  expect(parents).toEqual(["DIV", "SPAN", "SPAN"]);
  expect([...root.querySelectorAll("span")].map((span) => span.textContent)).toContain("words");
});

test("a Dropzone with no settings takes no focus, lets drags bubble and shows a refused drag in red", async () => {
  const { parent, root } = shown();
  expect(document.activeElement).not.toBe(root);
  const heard: string[] = [];
  parent.addEventListener("dragenter", (event) => heard.push(event.type));
  drag(root, "dragenter", dataOf([pdf]));
  const red = shown({ rejectColor: "red" }).root;
  drag(red, "dragenter", dataOf([pdf]));
  await settled();
  expect(heard).toEqual(["dragenter"]);
  const paint = (element: HTMLElement) => {
    element.style.transition = "none";
    return getComputedStyle(element).backgroundColor;
  };
  expect(paint(root)).toBe(paint(red));
  expect(paint(root)).not.toBe(paint(shown().root));
});

test("the classes of its parts are named for the parts", () => {
  expect(Dropzone.classes).toEqual({
    root: "osechi-Dropzone-root",
    inner: "osechi-Dropzone-inner",
    progressWrapper: "osechi-Dropzone-progressWrapper",
    progress: "osechi-Dropzone-progress",
  });
  expect(Dropzone.FullScreen.classes).toEqual({
    root: "osechi-DropzoneFullScreen-root",
    dropzone: "osechi-DropzoneFullScreen-dropzone",
    inner: "osechi-DropzoneFullScreen-inner",
    progressWrapper: "osechi-DropzoneFullScreen-progressWrapper",
    progress: "osechi-DropzoneFullScreen-progress",
  });
});

const barIn = (root: HTMLElement) => root.querySelector('[role="progressbar"]');

test("progress shows the uploading part and a bar with its value, and takes no files until it is taken away", async () => {
  const [sent, setSent] = createSignal<number | undefined>(0);
  const { root, input, dropped } = shown({
    get progress() {
      return sent();
    },
    styles: { progressWrapper: { opacity: 0.5 } },
  });
  expect([states(root), root.textContent, root.ariaBusy]).toEqual([
    ["uploading"],
    "uploading",
    "true",
  ]);
  expect([barIn(root)?.ariaValueNow, barIn(root)?.ariaLabel]).toEqual(["0", "Upload progress"]);
  const wrapper = root.querySelector<HTMLElement>(".osechi-Dropzone-progressWrapper");
  expect(wrapper?.style.opacity).toBe("0.5");
  setSent(40);
  flush();
  expect(barIn(root)?.ariaValueNow).toBe("40");
  pick(input, [png()]);
  drag(root, "drop", dataOf([png()]));
  await settled();
  expect(dropped).toEqual([]);
  setSent(undefined);
  flush();
  expect([states(root), barIn(root), root.ariaBusy]).toEqual([["idle"], null, null]);
  pick(input, [png()]);
  await settled();
  expect(dropped).toEqual(["a.png"]);
});

test("progressProps name and size the bar, and what they leave out keeps its default", () => {
  const given = shown({
    progress: 5,
    progressProps: { "aria-label": "Photos", size: 9, class: "mine" },
  }).root;
  const height = (root: HTMLElement) =>
    getComputedStyle(root.querySelector(".osechi-Dropzone-progress") as HTMLElement).height;
  expect([barIn(given)?.ariaLabel, height(given)]).toEqual(["Photos", "9px"]);
  expect(given.querySelector(".osechi-Dropzone-progress")?.matches(".mine")).toBe(true);
  const unnamed = shown({ progress: 5, progressProps: { class: "mine" } }).root;
  expect([barIn(unnamed)?.ariaLabel, height(unnamed)]).toEqual(["Upload progress", "4px"]);
});

test("a size among the attributes of the bar is written on it and does not size it", () => {
  const { root } = shown({ progress: 5, attributes: { progress: { size: "9" } } });
  const bar = root.querySelector<HTMLElement>(".osechi-Dropzone-progress");
  expect([bar?.getAttribute("size"), bar && getComputedStyle(bar).height]).toEqual(["9", "4px"]);
});

test("the root is a button with a hidden input only while a press and a key open the dialog", () => {
  const told = (given: Partial<DropzoneProps>) => {
    const { root, input } = shown(given);
    return [root.role, root.ariaDisabled, input.checkVisibility()];
  };
  expect(told({})).toEqual(["button", null, false]);
  expect(told({ disabled: true })).toEqual(["button", "true", false]);
  for (const given of [
    { loading: true },
    { progress: 0 },
    { activateOnClick: false },
    { activateOnKeyboard: false },
    { inputProps: { required: true } },
    { disabled: true, activateOnClick: false },
  ]) {
    expect(told(given), JSON.stringify(given)).toEqual(["presentation", null, true]);
  }
  expect(told({ role: "group", disabled: true })).toEqual(["group", null, true]);
  expect(told({ role: "button", inputProps: { required: "" } })).toEqual(["button", null, true]);
  expect(told({ inputProps: { required: false } })).toEqual(["button", null, false]);
});

test("the root keeps the focus while it loads, and takes none when disabled or without the keyboard", () => {
  const [covered, setCovered] = createSignal(false);
  const { root } = shown({
    get loading() {
      return covered();
    },
  });
  root.focus();
  setCovered(true);
  flush();
  expect([document.activeElement === root, root.tabIndex]).toEqual([true, -1]);
  for (const given of [{ disabled: true }, { activateOnKeyboard: false }, { loading: false }]) {
    const zone = shown(given).root;
    expect(zone.hasAttribute("tabindex"), JSON.stringify(given)).toBe("loading" in given);
  }
});

test("a part outside a Dropzone says which component it needs", () => {
  const parent = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Errored fallback={(error) => <output>{String(error())}</output>}>
        <Dropzone.Accept>accept</Dropzone.Accept>
      </Errored>
    ),
    parent,
  );
  onTeardown(() => {
    dispose();
    parent.remove();
  });
  flush();
  expect(parent.textContent).toContain("Dropzone.Accept must be rendered inside Dropzone.");
});
