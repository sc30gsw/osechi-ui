import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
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
  return ![opacity, pointerEvents, visibility].some((value) =>
    ["0", "none", "hidden"].includes(value),
  );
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
    classes: { root: "own-root", dropzone: "own-zone", inner: "own-inner" },
    styles: { inner: { color: "red" } },
  });
  expect(page.contains(root)).toBe(true);
  expect(getComputedStyle(root).zIndex).toBe("5");
  expect([root.matches(".own-root"), zone.matches(".own-zone")]).toEqual([true, true]);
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
