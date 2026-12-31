import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { Dropzone, type DropzoneFullScreenProps } from "#/dist/index.js";
import "#/tests/support/stylesheets.ts";
import { dataOf, drag, nativeDialogs, png } from "../../../tests/support/file-events.ts";
import { onTeardown, settled } from "#/tests/support/harness.tsx";

function shown(given: Partial<DropzoneFullScreenProps> = {}) {
  const dropped: string[] = [];
  const page = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Dropzone.FullScreen
        onDrop={(files: File[]) => dropped.push(...files.map(({ name }) => name))}
        {...given}
      >
        Drop files here
      </Dropzone.FullScreen>
    ),
    page,
  );
  onTeardown(() => {
    dispose();
    page.remove();
  });
  flush();
  const root = document.querySelector<HTMLElement>(".osechi-DropzoneFullScreen-root");
  const zone = root?.querySelector<HTMLElement>(".osechi-DropzoneFullScreen-dropzone");
  if (!root || !zone) throw new Error("Dropzone.FullScreen rendered no root or dropzone.");
  return { page, root, zone, dropped };
}

const covers = (root: HTMLElement) => {
  const { opacity, pointerEvents, visibility } = root.style;
  const hides = [opacity === "0", pointerEvents === "none", visibility === "hidden"];
  if (new Set(hides).size > 1) {
    throw new Error(`Dropzone.FullScreen is half hidden: ${root.style.cssText}`);
  }
  return !hides.includes(true);
};

test("Dropzone.FullScreen covers the page while files are dragged over it, and gives the drop to onDrop", async () => {
  const { page, root, zone, dropped } = shown();
  expect(covers(root)).toBe(false);
  expect(page.contains(root)).toBe(false);

  drag(page, "dragenter");
  flush();
  expect(covers(root)).toBe(true);

  drag(zone, "dragenter");
  drag(page, "dragleave");
  drag(zone, "drop", dataOf([png()]));
  await settled();
  expect(covers(root)).toBe(false);
  expect(dropped).toEqual(["a.png"]);
});

test("Dropzone.FullScreen hides with unstyled, and when active turns false during a drag", () => {
  const [active, setActive] = createSignal(true);
  const { page, root } = shown({
    unstyled: true,
    get active() {
      return active();
    },
  });
  expect(covers(root)).toBe(false);
  drag(page, "dragenter");
  flush();
  expect(covers(root)).toBe(true);
  setActive(false);
  flush();
  expect(covers(root)).toBe(false);
});

test("Dropzone.FullScreen renders in place without a portal, takes a zIndex, and gives classes and styles to its parts", () => {
  const { page, root, zone } = shown({
    withinPortal: false,
    zIndex: 5,
    progress: 40,
    classes: {
      root: "own-root",
      dropzone: "own-zone",
      inner: "own-inner",
      progressWrapper: "own-wrapper",
      progress: "own-progress",
    },
    styles: { inner: { color: "red" } },
  });
  expect(page.contains(root)).toBe(true);
  expect(getComputedStyle(root).zIndex).toBe("5");
  expect([root.matches(".own-root"), zone.matches(".own-zone")]).toEqual([true, true]);
  expect(zone.querySelector(".own-wrapper > .own-progress")).not.toBeNull();
  const inner = zone.querySelector<HTMLElement>(".own-inner");
  expect(inner?.style.color).toBe("red");
  expect(inner?.matches(".osechi-Dropzone-inner")).toBe(true);
});

test("a press on Dropzone.FullScreen opens no dialog unless activateOnClick is given", () => {
  const { zone } = shown();
  const input = zone.querySelector("input") as HTMLInputElement;
  const dialogs = nativeDialogs(input);
  zone.click();
  expect(dialogs.opened).toBe(0);
});

test("Dropzone.FullScreen stays over the page when a value that active reads changes and active stays true", () => {
  const [files, setFiles] = createSignal<string[]>([]);
  const { page, root } = shown({
    get active() {
      return files().length < 3;
    },
  });
  drag(page, "dragenter");
  setFiles(["uploaded.png"]);
  flush();
  expect(covers(root)).toBe(true);
});

test("Dropzone.FullScreen with dragEventsBubbling={false} stays while the drag moves on it, and hides at the drop", async () => {
  const { page, root, zone, dropped } = shown({ dragEventsBubbling: false });
  drag(page, "dragenter");
  drag(zone, "dragenter");
  drag(page, "dragleave");
  flush();
  expect(covers(root)).toBe(true);
  drag(zone, "drop", dataOf([png()]));
  await settled();
  expect(covers(root)).toBe(false);
  expect(dropped).toEqual(["a.png"]);
});

test("Dropzone.FullScreen with unstyled drops the look of the overlay that loading shows", () => {
  const { root } = shown({ unstyled: true, loading: true });
  expect(root.querySelector(".osechi-LoadingOverlay-root")?.className).toBe(
    "osechi-LoadingOverlay-root",
  );
});

test("Dropzone.FullScreen keeps its own props off its root, and gives the look to the Dropzone in it", () => {
  const { root, zone } = shown({
    variant: "filled",
    radius: 7,
    portalProps: { class: "own-portal" },
  });
  const own = ["active", "dropzone", "portalprops", "radius", "variant", "withinportal"];
  expect(own.filter((name) => root.hasAttribute(name))).toEqual([]);
  expect(getComputedStyle(zone).borderTopLeftRadius).toBe("7px");
});

test("Dropzone.FullScreen sees a drag that an element of the page keeps to itself", () => {
  const { page, root } = shown();
  const kept = page.appendChild(document.createElement("div"));
  for (const type of ["dragenter", "dragleave", "drop"] as const) {
    kept.addEventListener(type, (event) => event.stopPropagation());
  }
  for (const end of ["dragleave", "drop"] as const) {
    drag(kept, "dragenter");
    flush();
    expect(covers(root)).toBe(true);
    drag(kept, end);
    flush();
    expect(covers(root)).toBe(false);
  }
});

test("Dropzone.FullScreen listens to the page only while it is on it and active", () => {
  onTeardown(() => vi.restoreAllMocks());
  const added = vi.spyOn(document, "addEventListener");
  const removed = vi.spyOn(document, "removeEventListener");
  const dragsOf = (calls: readonly (readonly unknown[])[]) =>
    calls.filter(([type]) => /^(drag|drop)/.test(String(type)));
  const [active, setActive] = createSignal(false);
  shown({
    preventDropOnDocument: false,
    get active() {
      return active();
    },
  });
  added.mockClear();
  setActive(true);
  flush();
  expect(dragsOf(added.mock.calls)).toHaveLength(3);
  setActive(false);
  flush();
  expect(dragsOf(removed.mock.calls)).toEqual(dragsOf(added.mock.calls));
});
