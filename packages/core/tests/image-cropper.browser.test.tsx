import { type JSX, render } from "@solidjs/web";
import {
  action,
  createMemo,
  createOptimistic,
  createSignal,
  Errored,
  flush,
  Loading,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { drawnUntil, loadedOrFailed } from "#/spec/fixtures.ts";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { createImageCropper, ImageCropper, OsechiProvider } =
  (await import("#/dist/index.js")) as typeof Library;

type Controller = Library.ImageCropperController;
type Props = Library.ImageCropperProps;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", failed);
  document.head.append(stylesheet);
});

let gate: SolidDiagnosticsGate;
const cleanups: (() => void)[] = [];

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  expect(gate.finishDescribed()).toEqual([]);
});

const quarters = { topLeft: "#f00", topRight: "#0f0", bottomLeft: "#00f", bottomRight: "#fff" };

function photo(width: number, height: number): string {
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width, height });
  const paint = canvas.getContext("2d");
  if (paint === null) throw new Error("no canvas");
  const [x, y] = [width / 2, height / 2];
  const parts = [
    [quarters.topLeft, 0, 0],
    [quarters.topRight, x, 0],
    [quarters.bottomLeft, 0, y],
    [quarters.bottomRight, x, y],
  ] as const;
  for (const [colour, left, top] of parts) {
    paint.fillStyle = colour;
    paint.fillRect(left, top, x, y);
  }
  return canvas.toDataURL();
}

const wide = photo(400, 200);
const small = photo(40, 20);
const tall = photo(200, 400);

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

function mounted(view: () => JSX.Element, width = 200) {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.width = `${width}px`;
  const dispose = render(view, host);
  flush();
  const find = <E extends HTMLElement>(selector: string): E => {
    const found = host.querySelector<E>(selector);
    if (found === null) throw new Error(`nothing is at ${selector}`);
    return found;
  };
  const once = () => {
    dispose();
    host.remove();
  };
  cleanups.push(once);
  return {
    host,
    viewport: () => find('[role="group"]'),
    image: () => find<HTMLImageElement>("img"),
    overlay: () => find("[data-shape]"),
    button: (name: string) => find<HTMLButtonElement>(`[aria-label="${name}"]`),
    find,
  };
}

type Page = ReturnType<typeof mounted>;

const isMeasured = async (page: Page) => {
  await loadedOrFailed(page.image());
  await drawnUntil(
    () => page.overlay().getBoundingClientRect().width > 0,
    "the window of the cropper has no width",
  );
};

async function cropper(props: Props = {}, width?: number) {
  const page = mounted(() => <ImageCropper src={wide} {...props} />, width);
  await isMeasured(page);
  return page;
}

async function controlled(
  options: Library.ImageCropperControllerOptions = {},
  props: Props = {},
  width?: number,
) {
  const made: { controller?: Controller } = {};
  const page = mounted(() => {
    const controller = createImageCropper(options);
    made.controller = controller;
    return <ImageCropper src={wide} {...props} controller={controller} />;
  }, width);
  await isMeasured(page);
  if (made.controller === undefined) throw new Error("the page has no controller");
  return { ...page, controller: made.controller };
}

const middleOf = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

type At = { readonly x: number; readonly y: number };

function pointer(
  page: Page,
  { id = 1, type = "mouse", on }: { id?: number; type?: string; on?: Element } = {},
) {
  const viewport = page.viewport();
  viewport.setPointerCapture = vi.fn();
  const send = (name: string, at: At, target: Element = viewport, button = 0) => {
    const middle = middleOf(viewport);
    target.dispatchEvent(
      new PointerEvent(name, {
        bubbles: true,
        cancelable: true,
        pointerId: id,
        pointerType: type,
        button,
        clientX: middle.x + at.x,
        clientY: middle.y + at.y,
      }),
    );
    flush();
  };
  return {
    down: (at: At, button?: number) => send("pointerdown", at, on ?? viewport, button),
    move: (at: At) => send("pointermove", at),
    up: (at: At) => send("pointerup", at),
    cancel: (at: At) => send("pointercancel", at),
    loses: (at: At) => send("lostpointercapture", at),
  };
}

function key(page: Page, name: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key: name,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  page.viewport().dispatchEvent(event);
  flush();
  return event.defaultPrevented;
}

function wheel(page: Page, deltaY: number) {
  const event = new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true });
  page.viewport().dispatchEvent(event);
  return event.defaultPrevented;
}

function shownAs(page: Page) {
  const { a, b, c, d, e, f } = new DOMMatrix(getComputedStyle(page.image()).transform);
  return [a, b, c, d, e, f].map((part) => Math.round(part * 1000) / 1000 + 0);
}

const point = (x: number, y: number) => ({ x, y });

const dataUrlOf = (controller: Controller) => controller.getCroppedImage({ output: "dataURL" });

test("the image fits in the viewport, and the window is the largest of its aspect ratio in it", async () => {
  const onCropChange = vi.fn();
  const page = await controlled({ aspectRatio: 1, onCropChange });
  expect(page.controller.cropSize()).toEqual({ width: 100, height: 100 });
  expect([page.image().style.width, page.image().style.height]).toEqual(["200px", "100px"]);
  const crop = {
    pixels: { x: 100, y: 0, width: 200, height: 200, rotation: 0 },
    percent: { x: 25, y: 0, width: 50, height: 100, rotation: 0 },
  };
  expect(onCropChange.mock.calls).toEqual([[crop]]);
  expect(page.controller.getCropData()).toEqual(crop.pixels);
});

test("an image smaller than the viewport is shown as large as fits", async () => {
  const page = await controlled({ aspectRatio: 1 }, { src: small });
  expect(page.controller.cropSize()).toEqual({ width: 100, height: 100 });
  expect(page.controller.getCropData()).toMatchObject({ x: 10, y: 0, width: 20, height: 20 });
});

test("before the image has loaded it is hidden, there is no window, and no crop", async () => {
  const made: { controller?: Controller } = {};
  const page = mounted(() => {
    made.controller = createImageCropper();
    return <ImageCropper controller={made.controller} />;
  });
  expect(page.image().style.visibility).toBe("hidden");
  expect(page.overlay().style.display).toBe("none");
  expect(made.controller?.cropSize()).toBeNull();
  expect(made.controller?.getCropData()).toBeNull();
  await expect(made.controller?.getCroppedImage()).rejects.toThrow("image is not loaded yet");
});

test("a photo larger than the viewport stays inside it as it loads, before it is measured", async () => {
  const page = mounted(() => <ImageCropper src={photo(600, 300)} />);
  const width = await new Promise((resolve) => {
    const read = () => resolve(page.image().getBoundingClientRect().width);
    page.host.addEventListener("load", read, { capture: true, once: true });
  });
  expect(width).toBe(200);
});

test("without an aspect ratio the window follows the viewport, and follows a new one", async () => {
  const [aspectRatio, setAspectRatio] = createSignal<number>();
  const page = await controlled({ aspectRatio });
  expect(page.controller.cropSize()).toEqual({ width: 100, height: 100 });
  setAspectRatio(2);
  flush();
  expect(page.controller.getCropData()).toMatchObject({ width: 400, height: 200 });
});

test("a drag with a pointer moves the image as far as it still fills the window", async () => {
  const onCropChange = vi.fn();
  const page = await controlled({ aspectRatio: 1, onCropChange });
  onCropChange.mockClear();
  const mouse = pointer(page);
  mouse.down(point(0, 0));
  expect(page.viewport().hasAttribute("data-active")).toBe(true);
  mouse.move(point(20, 30));
  expect(page.controller.crop()).toEqual(point(20, 0));
  mouse.move(point(90, 30));
  expect(page.controller.crop()).toEqual(point(50, 0));
  mouse.up(point(90, 30));
  expect(page.viewport().hasAttribute("data-active")).toBe(false);
  mouse.move(point(0, 0));
  expect(page.controller.crop()).toEqual(point(50, 0));
  expect(onCropChange).toHaveBeenCalledTimes(2);
});

test("a tap puts the tapped place in the middle, and a drag that comes back to its start does not", async () => {
  const page = await controlled({ aspectRatio: 1, defaultZoom: 2 });
  const mouse = pointer(page);
  mouse.down(point(30, -20));
  mouse.move(point(32, -20));
  mouse.up(point(32, -20));
  expect(page.controller.crop()).toEqual(point(-30, 20));
  mouse.down(point(0, 0));
  mouse.move(point(40, 0));
  mouse.move(point(0, 0));
  mouse.up(point(0, 0));
  expect(page.controller.crop()).toEqual(point(-30, 20));
  mouse.down(point(10, 0));
  mouse.cancel(point(10, 0));
  expect(page.controller.crop()).toEqual(point(-30, 20));
});

test("a tap moves the window of a resizable cropper to the tapped place", async () => {
  const page = await controlled({ aspectRatio: 1, resizable: true });
  key(page, "[", { shiftKey: true });
  const mouse = pointer(page);
  mouse.down(point(-60, 0));
  mouse.up(point(-60, 0));
  expect(middleOf(page.overlay()).x - middleOf(page.viewport()).x).toBeCloseTo(-60, 3);
  expect(page.controller.crop()).toEqual(point(0, 0));
});

test("only the main button drags, and a second pointer joins only as a finger beside a finger", async () => {
  const page = await controlled({ aspectRatio: 1 });
  const mouse = pointer(page);
  mouse.down(point(0, 0), 2);
  mouse.move(point(20, 0));
  expect(page.controller.crop()).toEqual(point(0, 0));
  mouse.down(point(0, 0));
  const finger = pointer(page, { id: 2, type: "touch" });
  finger.down(point(40, 0));
  finger.move(point(80, 0));
  expect(page.controller.crop()).toEqual(point(0, 0));
  expect(page.controller.zoom()).toBe(1);
});

test("two fingers zoom around the place between them, and the one that stays drags on", async () => {
  const page = await controlled({ aspectRatio: 1, defaultZoom: 2 });
  const one = pointer(page, { id: 1, type: "touch" });
  const two = pointer(page, { id: 2, type: "touch" });
  one.down(point(-10, 0));
  two.down(point(30, 0));
  one.move(point(-30, 0));
  expect(page.controller.zoom()).toBe(3);
  expect(page.controller.crop()).toEqual(point(-15, 0));
  two.up(point(30, 0));
  one.move(point(-40, 0));
  expect(page.controller.crop()).toEqual(point(-25, 0));
  one.up(point(-40, 0));
  expect(page.controller.crop()).toEqual(point(-25, 0));
});

test("a pinch keeps its place at the zoom that the app takes", async () => {
  const [zoom, setZoom] = createSignal(2);
  const page = await controlled({
    aspectRatio: 1,
    zoom,
    onZoomChange: (next) => setZoom(Math.min(next, 2.5)),
  });
  const one = pointer(page, { id: 1, type: "touch" });
  const two = pointer(page, { id: 2, type: "touch" });
  one.down(point(0, 0));
  two.down(point(40, 0));
  two.move(point(80, 0));
  expect(page.controller.zoom()).toBe(2.5);
  expect(page.controller.crop()).toEqual(point(15, 0));
});

test("disabling the cropper, and another src, end what the pointer was doing", async () => {
  const [disabled, setDisabled] = createSignal(false);
  const page = await controlled(
    { aspectRatio: 1 },
    {
      get disabled() {
        return disabled();
      },
    },
  );
  const mouse = pointer(page);
  mouse.down(point(0, 0));
  setDisabled(true);
  flush();
  expect(page.viewport().hasAttribute("data-active")).toBe(false);
  setDisabled(false);
  flush();
  mouse.move(point(20, 0));
  expect(page.controller.crop()).toEqual(point(0, 0));
});

test("the arrow keys move the image by 10 pixels, by 50 with Shift, and plus and minus zoom it", async () => {
  const page = await controlled({ aspectRatio: 1, defaultZoom: 3 });
  expect(key(page, "ArrowRight")).toBe(true);
  expect(key(page, "ArrowDown", { shiftKey: true })).toBe(true);
  expect(page.controller.crop()).toEqual(point(10, 50));
  key(page, "ArrowLeft", { shiftKey: true });
  key(page, "ArrowUp");
  expect(page.controller.crop()).toEqual(point(-40, 40));
  for (const name of ["+", "=", "+"]) key(page, name);
  expect(page.controller.zoom()).toBe(3.3);
  key(page, "-");
  expect(page.controller.zoom()).toBe(3.2);
});

test("other keys, keys with Control, Alt or Meta and prevented keys are left to the page", async () => {
  const page = await controlled({ aspectRatio: 1, defaultZoom: 2 }, {});
  for (const init of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
    expect(key(page, "ArrowRight", init)).toBe(false);
  }
  expect(key(page, "a")).toBe(false);
  expect(key(page, "]")).toBe(false);
  expect(page.controller.crop()).toEqual(point(0, 0));
});

test("the wheel zooms by zoomStep for each 100 pixels, and scrolls the page at a limit", async () => {
  const page = await controlled({ maxZoom: 1.3 });
  expect(wheel(page, 100), "at the least zoom").toBe(false);
  expect(wheel(page, -100)).toBe(true);
  expect(wheel(page, -50)).toBe(true);
  flush();
  expect(page.controller.zoom()).toBe(1.15);
  expect(wheel(page, -1000)).toBe(true);
  expect(wheel(page, -100), "at the greatest zoom").toBe(false);
  flush();
  expect(page.controller.zoom()).toBe(1.3);
});

test("a disabled cropper takes no pointer, key or wheel, and no focus", async () => {
  const page = await controlled({ defaultZoom: 2, resizable: true }, { disabled: true });
  const mouse = pointer(page);
  mouse.down(point(0, 0));
  mouse.move(point(20, 0));
  expect(key(page, "ArrowRight")).toBe(false);
  expect(wheel(page, -100)).toBe(false);
  expect(page.controller.crop()).toEqual(point(0, 0));
  expect(page.viewport().hasAttribute("tabindex")).toBe(false);
  expect(page.viewport().getAttribute("aria-disabled")).toBe("true");
  expect(page.host.querySelectorAll("[data-corner]").length).toBe(0);
  expect(page.host.querySelectorAll("[data-disabled]").length).toBe(2);
});

test("a resizable window moves and changes its size with the pointer and the keyboard, inside the image", async () => {
  const page = await controlled({ aspectRatio: 1, resizable: true });
  expect(page.viewport().getAttribute("aria-keyshortcuts")).toBe("[ ]");
  key(page, "[");
  expect(page.controller.cropSize()).toEqual({ width: 90, height: 90 });
  key(page, "ArrowRight", { shiftKey: true });
  expect(page.controller.getCropData()).toMatchObject({ x: 200, y: 0, width: 180, height: 180 });
  key(page, "]", { shiftKey: true });
  expect(page.controller.cropSize()).toEqual({ width: 100, height: 100 });
  const body = pointer(page, { on: page.overlay() });
  body.down(point(40, 0));
  body.move(point(-160, 0));
  body.up(point(-160, 0));
  expect(page.controller.getCropData()).toMatchObject({ x: 0, y: 0 });
  const corner = pointer(page, { on: page.find('[data-corner="bottom-right"]') });
  corner.down(point(0, 0));
  expect(document.activeElement).toBe(page.viewport());
  corner.move(point(-20, -20));
  expect(page.controller.cropSize()?.width).toBeCloseTo(80, 6);
  corner.move(point(-200, -200));
  expect(page.controller.cropSize()).toEqual({ width: 32, height: 32 });
  corner.loses(point(-200, -200));
  corner.move(point(0, 0));
  expect(page.controller.cropSize()).toEqual({ width: 32, height: 32 });
});

test("setCrop, zoomBy, rotateBy and the flips see what was asked for before them in one handler", async () => {
  const page = await controlled({ aspectRatio: 1 });
  const { controller } = page;
  controller.setZoom(2);
  controller.setCrop(point(500, 500));
  controller.zoomBy(0.5);
  controller.zoomBy(0.5);
  controller.rotateBy(45);
  controller.rotateBy(45);
  controller.flipHorizontal();
  controller.flipVertical();
  controller.flipVertical();
  expect(controller.getZoom()).toBe(3);
  expect(controller.getRotation()).toBe(90);
  expect(controller.getFlip()).toEqual({ horizontal: true, vertical: false });
  const asked = { crop: controller.getCrop(), size: controller.getCropSize() };
  const data = controller.getCropData();
  flush();
  expect([controller.zoom(), controller.rotation()]).toEqual([3, 90]);
  expect({ crop: controller.crop(), size: controller.cropSize() }).toEqual(asked);
  expect(controller.getCropData()).toEqual(data);
});

test("numbers that are not finite are left out, and the zoom keeps to its limits as they are now", async () => {
  const [maxZoom, setMaxZoom] = createSignal(3);
  const page = await controlled({ maxZoom, defaultRotation: 10 });
  const { controller } = page;
  for (const bad of [Number.NaN, Infinity]) {
    controller.setZoom(bad);
    controller.setRotation(bad);
  }
  flush();
  expect([controller.zoom(), controller.rotation()]).toEqual([1, 10]);
  controller.setZoom(9);
  flush();
  expect(controller.zoom()).toBe(3);
  setMaxZoom(4);
  flush();
  controller.setZoom(9);
  flush();
  expect(controller.zoom()).toBe(4);
});

test("an app that holds the zoom and refuses a change keeps it, and getZoom reads it again", async () => {
  const onZoomChange = vi.fn();
  const page = await controlled({ zoom: 2, onZoomChange });
  page.controller.zoomBy(1);
  expect(onZoomChange).toHaveBeenLastCalledWith(3);
  flush();
  await Promise.resolve();
  expect([page.controller.zoom(), page.controller.getZoom()]).toEqual([2, 2]);
});

test("the controller gives onCropChange the crop that is shown when the app takes another zoom", async () => {
  const [zoom, setZoom] = createSignal(2);
  const seen: unknown[] = [];
  const page = mounted(() => {
    const controller = createImageCropper({
      aspectRatio: 1,
      zoom,
      onZoomChange: (next) => setZoom(Math.min(next, 2.05)),
      onCropChange: ({ pixels }) =>
        seen.push([controller.getZoom(), pixels, controller.getCropData()]),
    });
    return <ImageCropper controller={controller} src={wide} />;
  });
  await isMeasured(page);
  seen.length = 0;
  page.viewport().dispatchEvent(new KeyboardEvent("keydown", { key: "+", bubbles: true }));
  await vi.waitFor(() => expect(seen).toHaveLength(1), { interval: 5 });
  const told = { x: 151, y: 51, width: 98, height: 98, rotation: 0 };
  expect(seen).toEqual([[2.05, told, told]]);
});

test("a real press of Reset, with a zoom that the app takes, calls onCropChange once", async () => {
  const [zoom, setZoom] = createSignal(3);
  const onCropChange = vi.fn();
  const page = await cropper({
    aspectRatio: 1,
    withControls: true,
    get zoom() {
      return zoom();
    },
    onZoomChange: setZoom,
    onCropChange,
  });
  key(page, "ArrowLeft");
  onCropChange.mockClear();
  await userEvent.click(page.button("Reset"));
  await vi.waitFor(() => expect(shownAs(page)).toEqual([1, 0, 0, 1, 0, 0]), { interval: 5 });
  expect(onCropChange.mock.calls.map(([{ pixels }]) => pixels)).toEqual([
    { x: 100, y: 0, width: 200, height: 200, rotation: 0 },
  ]);
});

test("a real press of Reset, with a zoom that the app takes after it flips the image, calls onCropChange once", async () => {
  const [zoom, setZoom] = createSignal(3);
  const onCropChange = vi.fn();
  const page = mounted(() => {
    const controller = createImageCropper({
      aspectRatio: 1,
      zoom,
      onZoomChange: (next) => {
        controller.flipHorizontal();
        setZoom(next);
      },
      onCropChange,
    });
    return <ImageCropper controller={controller} src={wide} withControls />;
  });
  await isMeasured(page);
  key(page, "ArrowLeft");
  onCropChange.mockClear();
  await userEvent.click(page.button("Reset"));
  await vi.waitFor(() => expect(shownAs(page)).toEqual([-1, 0, 0, 1, 0, 0]), { interval: 5 });
  expect(onCropChange).toHaveBeenCalledTimes(1);
});

test("a zoom set from onCropChange, on a real key, is the last one that onZoomChange is told", async () => {
  const told: number[] = [];
  const page = mounted(() => {
    const controller = createImageCropper({
      aspectRatio: 1,
      defaultZoom: 2,
      maxZoom: 3,
      zoomStep: 1,
      onZoomChange: (next) => told.push(next),
      onCropChange: ({ pixels }) => {
        if (pixels.width < 80) controller.setZoom(2);
      },
    });
    return <ImageCropper controller={controller} src={wide} />;
  });
  await isMeasured(page);
  page.viewport().focus();
  await userEvent.keyboard("+");
  await vi.waitFor(() => expect(told).toHaveLength(1), { interval: 5 });
  expect(told).toEqual([2]);
  expect(shownAs(page)).toEqual([2, 0, 0, 2, 0, 0]);
});

test.for<[how: string, use: (page: Page) => Promise<void>]>([
  ["a key", () => userEvent.keyboard("{ArrowRight}")],
  [
    "a press on the track",
    (page) => userEvent.click(page.find(`.${ImageCropper.Controls.classes.zoomSlider}`)),
  ],
])("onZoomChange reads the zoom that %s of the slider gave", async ([, use]) => {
  const read: [told: number, shown: number][] = [];
  const page = mounted(() => {
    const controller = createImageCropper({
      onZoomChange: (next) => read.push([next, controller.zoom()]),
    });
    return <ImageCropper controller={controller} src={wide} withControls />;
  }, 600);
  await isMeasured(page);
  page.find('[role="slider"]').focus();
  await use(page);
  await vi.waitFor(() => expect(read.length).toBeGreaterThan(0), { interval: 5 });
  for (const [told, shown] of read) expect(shown).toBe(told);
});

test("a rotation set from onZoomChange, on Reset, is the last one that onRotationChange is told", async () => {
  const told: number[] = [];
  const page = await controlled({
    aspectRatio: 1,
    onZoomChange: (next) => {
      if (next === 1) page.controller.setRotation(45);
    },
    onRotationChange: (next) => told.push(next),
  });
  page.controller.setZoom(3);
  page.controller.setRotation(90);
  await frame();
  told.length = 0;
  page.controller.reset();
  await frame();
  expect(told).toEqual([45]);
  expect(page.controller.getRotation()).toBe(45);
});

test("two croppers that set each other's rotation settle on the one set last", async () => {
  const pair: Controller[] = [];
  const page = mounted(() => {
    const linked = (other: number) =>
      createImageCropper({
        defaultZoom: 1,
        onZoomChange: (next) => {
          if (next === 1) pair[0]?.setRotation(45);
        },
        onRotationChange: (next) => pair[other]?.setRotation(next),
      });
    pair.push(linked(1), linked(0));
    return (
      <>
        <ImageCropper controller={pair[0]} src={wide} />
        <ImageCropper controller={pair[1]} src={wide} />
      </>
    );
  });
  await isMeasured(page);
  pair[0]?.setZoom(3);
  pair[0]?.setRotation(90);
  await frame();
  expect(pair.map((each) => each.getRotation())).toEqual([90, 90]);
  pair[0]?.reset();
  await frame();
  expect(pair.map((each) => each.rotation())).toEqual([45, 45]);
});

test("a setter called as a part that a click mounts settles changes the cropper", async () => {
  const [isOpen, setIsOpen] = createSignal(false);
  const Panel = (props: { controller: Controller }) => {
    onSettled(() => props.controller.setZoom(2));
    return <span>open</span>;
  };
  const page = mounted(() => {
    const controller = createImageCropper();
    return (
      <>
        <button type="button" aria-label="Open" onClick={() => setIsOpen(true)} />
        <Show when={isOpen()}>
          <Panel controller={controller} />
        </Show>
        <ImageCropper controller={controller} src={wide} />
      </>
    );
  });
  await isMeasured(page);
  await userEvent.click(page.button("Open"));
  await vi.waitFor(() => expect(shownAs(page)).toEqual([2, 0, 0, 2, 0, 0]), {
    interval: 5,
  });
});

test("the refs of the viewport and the image are called once", async () => {
  const refs = { viewport: vi.fn(), image: vi.fn() };
  const page = mounted(() => (
    <ImageCropper src={wide}>
      <ImageCropper.Viewport ref={refs.viewport}>
        <ImageCropper.Image ref={refs.image} />
      </ImageCropper.Viewport>
    </ImageCropper>
  ));
  await isMeasured(page);
  expect(refs.viewport.mock.calls).toEqual([[page.viewport()]]);
  expect(refs.image.mock.calls).toEqual([[page.image()]]);
});

test("a src that is still to come shows the page's fallback first", async () => {
  const address = Promise.withResolvers<string>();
  const page = mounted(() => {
    const src = createMemo(() => address.promise);
    return (
      <Loading fallback={<b>Wait</b>}>
        <ImageCropper src={src()} />
      </Loading>
    );
  });
  expect(page.host.textContent).toBe("Wait");
  address.resolve(wide);
  await vi.waitFor(() => expect(page.image().src).toBe(wide), { interval: 5 });
  await isMeasured(page);
});

test("children that are null leave the usual layout and the usual controls", async () => {
  const page = await cropper({ withControls: true, children: null });
  expect(page.button("Rotate")).toBeVisible();
  const own = mounted(() => (
    <ImageCropper>
      <ImageCropper.Controls>{null}</ImageCropper.Controls>
    </ImageCropper>
  ));
  expect(own.button("Reset")).toBeVisible();
});

test("zooming out brings the image back over the window, and zooming in again leaves it there", async () => {
  const page = await controlled({ aspectRatio: 1, defaultZoom: 2 });
  const { controller } = page;
  controller.setCrop(point(150, 50));
  flush();
  expect(controller.crop()).toEqual(point(150, 50));
  controller.setZoom(1);
  flush();
  controller.setZoom(2);
  flush();
  expect(controller.crop()).toEqual(point(50, 0));
});

test("a viewport that shrinks and grows keeps the crop, and calls no onCropChange once it is back", async () => {
  const onCropChange = vi.fn();
  const page = await controlled({ aspectRatio: 1, defaultZoom: 2, onCropChange });
  page.controller.setCrop(point(150, 30));
  flush();
  const crop = page.controller.getCropData();
  onCropChange.mockClear();
  for (const width of [120, 333, 200]) {
    page.host.style.width = `${width}px`;
    await vi.waitFor(() => expect(page.image().style.width).toBe(`${width}px`), { interval: 5 });
    expect(page.controller.getCropData()).toEqual(crop);
  }
  expect(page.controller.crop().x).toBeCloseTo(150, 6);
  expect(onCropChange).not.toHaveBeenCalled();
});

test("reset puts everything back as it was first, and a flip calls no onCropChange", async () => {
  const calls: string[] = [];
  const page = await controlled({
    aspectRatio: 1,
    defaultZoom: 2,
    defaultRotation: 90,
    defaultFlip: { vertical: true },
    onZoomChange: (zoom) => calls.push(`zoom ${zoom}`),
    onRotationChange: (rotation) => calls.push(`rotation ${rotation}`),
    onFlipChange: (flip) => calls.push(`flip ${flip.horizontal} ${flip.vertical}`),
    onCropChange: () => calls.push("crop"),
  });
  const { controller } = page;
  const first = controller.getCropData();
  calls.length = 0;
  controller.flipHorizontal();
  flush();
  expect(calls).toEqual(["flip true true"]);
  controller.setZoom(3);
  controller.setCrop(point(10, 10));
  controller.setRotation(0);
  flush();
  calls.length = 0;
  controller.reset();
  flush();
  expect(calls).toEqual(["zoom 2", "rotation 90", "flip false true", "crop"]);
  expect(controller.getCropData()).toEqual(first);
  expect(controller.crop()).toEqual(point(0, 0));
});

test("another image starts again through the handlers, and the same image again keeps what was chosen", async () => {
  const [src, setSrc] = createSignal(wide);
  const [shown, setShown] = createSignal(true);
  const onCropChange = vi.fn();
  const onZoomChange = vi.fn();
  const controller: { is?: Controller } = {};
  const page = mounted(() => {
    const made = createImageCropper({ aspectRatio: 1, onCropChange, onZoomChange });
    controller.is = made;
    return (
      <Show when={shown()}>
        <ImageCropper controller={made} src={src()} />
      </Show>
    );
  });
  await isMeasured(page);
  controller.is?.setZoom(2);
  controller.is?.setCrop(point(20, 10));
  flush();
  onCropChange.mockClear();
  setShown(false);
  flush();
  expect(controller.is?.getCropData()).toBeNull();
  setShown(true);
  flush();
  await isMeasured(page);
  expect([controller.is?.zoom(), controller.is?.crop()]).toEqual([2, point(20, 10)]);
  expect(onCropChange).not.toHaveBeenCalled();
  onZoomChange.mockClear();
  setSrc(tall);
  flush();
  expect(page.image().style.visibility).toBe("hidden");
  await isMeasured(page);
  expect(onZoomChange.mock.calls).toEqual([[1]]);
  expect(controller.is?.crop()).toEqual(point(0, 0));
  expect(onCropChange).toHaveBeenCalledTimes(1);
});

test("a zoom that onLoad sets after the reset for another image stays", async () => {
  const [src, setSrc] = createSignal(wide);
  const made: { controller?: Controller } = {};
  const page = mounted(() => {
    const controller = createImageCropper();
    made.controller = controller;
    return (
      <ImageCropper controller={controller} src={src()}>
        <ImageCropper.Viewport>
          <ImageCropper.Image onLoad={() => controller.setZoom(3)} />
        </ImageCropper.Viewport>
      </ImageCropper>
    );
  });
  await isMeasured(page);
  setSrc(tall);
  flush();
  await isMeasured(page);
  expect(made.controller?.zoom()).toBe(3);
});

test("an image that fails to load hides the window and gives no crop", async () => {
  const [src, setSrc] = createSignal(wide);
  const onError = vi.fn();
  const page = mounted(() => (
    <ImageCropper src={src()}>
      <ImageCropper.Viewport>
        <ImageCropper.Image onError={onError} />
      </ImageCropper.Viewport>
    </ImageCropper>
  ));
  await isMeasured(page);
  setSrc("data:image/png;base64,AAAA");
  flush();
  await loadedOrFailed(page.image());
  await vi.waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
  expect(page.overlay().style.display).toBe("none");
});

test("the viewport is a group unless the app gives it another role, also through attributes", () => {
  const roleOf = (attributes?: { viewport: { role: "region" } }) =>
    mounted(() => <ImageCropper src={wide} attributes={attributes} />)
      .host.querySelector("[tabindex='0']")
      ?.getAttribute("role");
  expect(roleOf()).toBe("group");
  expect(roleOf({ viewport: { role: "region" } })).toBe("region");
});

async function pixelsOf(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width: image.naturalWidth, height: image.naturalHeight });
  const paint = canvas.getContext("2d");
  paint?.drawImage(image, 0, 0);
  const colourAt = (x: number, y: number) =>
    [...(paint?.getImageData(x, y, 1, 1).data ?? [])].join(" ");
  return { width: canvas.width, height: canvas.height, colourAt };
}

const [red, green, blue, white, clear] = [
  "255 0 0 255",
  "0 255 0 255",
  "0 0 255 255",
  "255 255 255 255",
  "0 0 0 0",
];

test("getCroppedImage draws what the window shows, turned and mirrored, as a data URL or a Blob", async () => {
  const page = await controlled({ aspectRatio: 1 });
  const { controller } = page;
  const drawn = async () => {
    const picture = await pixelsOf(await dataUrlOf(controller));
    const at = [
      [10, 10],
      [picture.width - 10, 10],
      [10, picture.height - 10],
      [picture.width - 10, picture.height - 10],
    ] as const;
    return { ...picture, corners: at.map(([x, y]) => picture.colourAt(x, y)) };
  };
  expect(await drawn()).toMatchObject({
    width: 200,
    height: 200,
    corners: [red, green, blue, white],
  });
  controller.flipHorizontal();
  expect((await drawn()).corners).toEqual([green, red, white, blue]);
  controller.flipHorizontal();
  controller.rotateBy(90);
  expect((await drawn()).corners).toEqual([blue, red, white, green]);
  const blob = await controller.getCroppedImage({ type: "image/jpeg", quality: 0.5 });
  expect(blob).toBeInstanceOf(Blob);
  expect(blob.type).toBe("image/jpeg");
});

test("a circle is square, and its picture is clear outside the circle", async () => {
  const page = await controlled({ cropShape: "circle", aspectRatio: 2 });
  expect(page.controller.aspectRatio()).toBe(1);
  expect(page.overlay().dataset.shape).toBe("circle");
  const picture = await pixelsOf(await dataUrlOf(page.controller));
  expect([picture.colourAt(2, 2), picture.colourAt(60, 60)]).toEqual([clear, red]);
});

test("the usual controls rotate, flip, zoom and reset, and the slider shows the zoom the app takes", async () => {
  const [zoom, setZoom] = createSignal(1);
  const page = await cropper({
    withControls: true,
    get zoom() {
      return zoom();
    },
    onZoomChange: (next) => setZoom(Math.min(next, 2)),
  });
  page.button("Rotate").click();
  page.button("Flip horizontal").click();
  page.button("Flip vertical").click();
  flush();
  expect(shownAs(page)).toEqual([0, 1, -1, 0, 0, 0]);
  const slider = page.find('[role="slider"]');
  slider.focus();
  await userEvent.keyboard("{End}");
  await frame();
  expect([slider.ariaValueNow, slider.ariaValueText]).toEqual(["2", "2.0×"]);
  page.button("Reset").click();
  flush();
  expect(shownAs(page)).toEqual([1, 0, 0, 1, 0, 0]);
});

test.for([
  { minZoom: 1.2, maxZoom: 2, zoomStep: 0.3, before: 1.7 },
  { minZoom: 1, maxZoom: 5, zoomStep: 0.3, before: 4.7 },
  { minZoom: 1, maxZoom: 4, zoomStep: 2 / 3, before: 3.333 },
  { minZoom: 1, maxZoom: 5, zoomStep: 1 / 15, before: 4.933 },
  { minZoom: 1, maxZoom: 2, zoomStep: 5, before: 1 },
])(
  "the slider ends at $maxZoom and goes back one step, from $minZoom by $zoomStep",
  async ({ before, ...limits }) => {
    const page = await cropper({ withControls: true, ...limits });
    page.find('[role="slider"]').focus();
    await userEvent.keyboard("{End}");
    await frame();
    expect(shownAs(page)[0]).toBe(limits.maxZoom);
    await userEvent.keyboard("{ArrowLeft}");
    await frame();
    expect(shownAs(page)[0]).toBe(before);
  },
);

test("the grid, the controls and a layout of the app's own show when asked for", async () => {
  const page = await cropper({ withGrid: true });
  expect(page.host.querySelectorAll("[data-position]").length).toBe(4);
  expect(page.host.querySelectorAll("button").length).toBe(0);
  const own = mounted(() => (
    <ImageCropper src={wide} withControls>
      <ImageCropper.Viewport aria-label="Your photo">
        <ImageCropper.Image alt="A street" />
      </ImageCropper.Viewport>
      <ImageCropper.Controls>Own</ImageCropper.Controls>
    </ImageCropper>
  ));
  await isMeasured(own);
  expect(own.viewport().getAttribute("aria-label")).toBe("Your photo");
  expect(own.image().alt).toBe("A street");
  expect(own.host.textContent).toBe("Own");
  expect(own.host.querySelectorAll("button").length).toBe(0);
});

test("the app's own handlers on the viewport run first, and one that prevents a key keeps it", async () => {
  const seen: string[] = [];
  const note = (event: Event) => seen.push(event.type);
  const page = mounted(() => (
    <ImageCropper src={wide} defaultZoom={2}>
      <ImageCropper.Viewport
        onPointerDown={note}
        onPointerMove={note}
        onPointerUp={note}
        onPointerCancel={note}
        onLostPointerCapture={note}
        onKeyDown={(event) => event.preventDefault()}
      >
        <ImageCropper.Image />
      </ImageCropper.Viewport>
    </ImageCropper>
  ));
  await isMeasured(page);
  const mouse = pointer(page);
  mouse.down(point(0, 0));
  mouse.move(point(20, 0));
  mouse.up(point(20, 0));
  mouse.cancel(point(20, 0));
  mouse.loses(point(20, 0));
  expect(seen).toEqual([
    "pointerdown",
    "pointermove",
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ]);
  key(page, "ArrowRight");
  expect(shownAs(page)).toEqual([2, 0, 0, 2, 20, 0]);
});

test("a copy of a controller is refused with what to do", () => {
  const page = mounted(() => (
    <Errored fallback={(error) => String(error())}>
      <ImageCropper controller={{ ...createImageCropper() }} />
    </Errored>
  ));
  expect(page.host.textContent).toContain("give controller what createImageCropper returned");
});

test("a press of Reset by the user puts everything back at once, and tells the app one rectangle", async () => {
  const onCropChange = vi.fn();
  const page = await cropper({ withControls: true, onCropChange, aspectRatio: 1 });
  const first = onCropChange.mock.lastCall;
  for (const name of ["Rotate", "Flip horizontal"]) await userEvent.click(page.button(name));
  key(page, "+");
  onCropChange.mockClear();
  await userEvent.click(page.button("Reset"));
  expect(shownAs(page)).toEqual([1, 0, 0, 1, 0, 0]);
  await vi.waitFor(() => expect(onCropChange.mock.calls).toEqual([first]));
});

test("a layout of the app's own, and controls of its own, are made once", async () => {
  const made: string[] = [];
  const Part = (props: { name: string }) => {
    made.push(untrack(() => props.name));
    return <span>{props.name}</span>;
  };
  const page = mounted(() => (
    <ImageCropper src={wide}>
      <Part name="layout" />
      <ImageCropper.Viewport>
        <ImageCropper.Image />
      </ImageCropper.Viewport>
      <ImageCropper.Controls>
        <Part name="controls" />
      </ImageCropper.Controls>
    </ImageCropper>
  ));
  await isMeasured(page);
  expect(made).toEqual(["layout", "controls"]);
});

test("an image that has loaded before the cropper is there, under a src chosen by a condition, is measured", async () => {
  const spies = [
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true),
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(400),
    vi.spyOn(HTMLImageElement.prototype, "naturalHeight", "get").mockReturnValue(200),
  ];
  cleanups.push(() => {
    for (const spy of spies) spy.mockRestore();
  });
  const [isTall] = createSignal(false);
  const photos = { tall, wide };
  const page = mounted(() => <ImageCropper src={isTall() ? photos.tall : photos.wide} />);
  await isMeasured(page);
});

test("an app places a corner and a line of the grid by its own class or by styles", async () => {
  const sheet = document.head.appendChild(document.createElement("style"));
  sheet.textContent = `
    .corner-by-class[data-corner="top-left"] { left: -12px }
    .line-by-class[data-position="1"] { left: 50% }`;
  cleanups.push(() => sheet.remove());
  const leftOf = async (props: Props, part: string) => {
    const page = mounted(() => (
      <ImageCropper src={wide} aspectRatio={1} resizable withGrid {...props} />
    ));
    await isMeasured(page);
    return getComputedStyle(page.find(part)).left;
  };
  const corner = '[data-corner="top-left"]';
  const line = '[data-orientation="vertical"][data-position="1"]';

  expect(await leftOf({ classes: { resizeHandle: "corner-by-class" } }, corner)).toBe("-12px");
  expect(await leftOf({ styles: { resizeHandle: { left: "-8px" } } }, corner)).toBe("-8px");
  expect(await leftOf({ classes: { gridLine: "line-by-class" } }, line)).toBe("50px");
  expect(await leftOf({ styles: { gridLine: { left: "10px" } } }, line)).toBe("10px");
});

test("what an action saves beside a photo that is still to come lands, and the photo then shows", async () => {
  const address = Promise.withResolvers<string>();
  const answer = Promise.withResolvers<void>();
  const app: { guess?: (value: boolean) => void } = {};
  const [saved, setSaved] = createSignal(false);
  const page = mounted(() => {
    const [guess, setGuess] = createOptimistic(() => saved());
    const loaded = createMemo(() => address.promise);
    app.guess = setGuess;
    return (
      <Loading fallback="Loading">
        <ImageCropper src={guess() ? loaded() : `${loaded()}`} />
      </Loading>
    );
  });
  const saving = action(function* () {
    app.guess?.(true);
    yield answer.promise;
    setSaved(true);
  })();
  flush();
  answer.resolve();
  await saving;
  flush();
  expect(saved()).toBe(true);
  address.resolve(wide);
  await vi.waitFor(() => expect(page.image().src).toBe(wide), { interval: 5 });
  await isMeasured(page);
});

test("each corner has the pointer of its diagonal and a mark turned to the middle", async () => {
  const page = await cropper({ resizable: true });
  const looks = [...page.overlay().querySelectorAll<HTMLElement>("[data-corner]")].map((corner) => [
    corner.dataset.corner,
    getComputedStyle(corner).cursor,
    getComputedStyle(corner, "::after").boxShadow.match(/-?\d+px -?\d+px/)?.[0],
  ]);
  expect(looks).toEqual([
    ["top-left", "nwse-resize", "3px 3px"],
    ["top-right", "nesw-resize", "-3px 3px"],
    ["bottom-left", "nesw-resize", "3px -3px"],
    ["bottom-right", "nwse-resize", "-3px -3px"],
  ]);
});

test("the theme's scale sizes the marks of the corners and the icons of the controls with the rest", async () => {
  const lengthsAt = async (scale: number) => {
    const page = mounted(() => (
      <OsechiProvider theme={{ scale }}>
        <ImageCropper src={wide} resizable withControls />
      </OsechiProvider>
    ));
    await isMeasured(page);
    const corner = page.find('[data-corner="top-left"]');
    const mark = getComputedStyle(corner, "::after").boxShadow.match(/([\d.]+)px/)?.[1];
    return {
      corner: Number.parseFloat(getComputedStyle(corner).width),
      mark: Number(mark),
      button: page.find("button").getBoundingClientRect().width,
      icon: page.find("button svg").getBoundingClientRect().width,
    };
  };
  const { corner, mark, button, icon } = await lengthsAt(1);

  expect(await lengthsAt(2)).toEqual({
    corner: corner * 2,
    mark: mark * 2,
    button: button * 2,
    icon: icon * 2,
  });
});
