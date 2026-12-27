import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";

const { createImageCropper, ImageCropper } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", failed);
  document.head.append(stylesheet);
});

function square(colour: string): string {
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width: 8, height: 8 });
  const paint = canvas.getContext("2d");
  if (paint === null) throw new Error("no canvas");
  paint.fillStyle = colour;
  paint.fillRect(0, 0, 8, 8);
  return canvas.toDataURL();
}

const pictures: Readonly<Record<string, string>> = { A: square("#f00"), B: square("#00f") };
const narrow = 200;
const leastPinch = 0.5;
const mostFrames = 10;

type Options = Library.ImageCropperControllerOptions;

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

function placed(options: Options, first?: string) {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.width = `${narrow}px`;
  const [src, setSrc] = createSignal(first);
  const [disabled, setDisabled] = createSignal(false);
  const made: { controller?: Library.ImageCropperController } = {};
  const dispose = render(() => {
    const controller = createImageCropper(options);
    made.controller = controller;
    return <ImageCropper controller={controller} src={src()} disabled={disabled()} />;
  }, host);
  flush();
  const find = <E extends HTMLElement>(selector: string) => host.querySelector<E>(selector) as E;
  const { controller } = made;
  if (controller === undefined) throw new Error("the page has no controller");
  const overlay = find("[data-shape]");
  return {
    host,
    controller,
    src,
    setSrc,
    setDisabled,
    viewport: find('[role="group"]'),
    image: find<HTMLImageElement>("img"),
    overlay,
    corner: () => find("[data-corner]"),
    isWide: async (width: number) => {
      const shown = () => overlay.getBoundingClientRect().width;
      for (let frame = 0; frame < mostFrames && shown() !== width; frame += 1) await nextFrame();
      expect(shown()).toBe(width);
    },
    leave: () => {
      dispose();
      host.remove();
    },
  };
}

async function placeIn(mode: string) {
  const [zoom, setZoom] = createSignal(2);
  let told = 0;
  const page = placed({
    ...(mode === "own" ? { defaultZoom: 2 } : { zoom, defaultZoom: 2 }),
    minZoom: 1,
    maxZoom: 3,
    onZoomChange: (next) => {
      told = next;
      if (mode === "takes") setZoom(next);
    },
  });
  const { controller, host, image, setSrc, src, viewport } = page;
  viewport.setPointerCapture = vi.fn();
  await nextFrame();
  await nextFrame();
  let width = narrow;
  const unit = () => width / 2;
  const load = async (name: string) => {
    if (src() === pictures[name]) {
      image.dispatchEvent(new Event("load"));
      return;
    }
    const arrives = new Promise((resolve) =>
      image.addEventListener("load", resolve, { once: true }),
    );
    setSrc(pictures[name]);
    flush();
    await arrives;
    await new Promise((resolve) => setTimeout(resolve));
  };
  const pinch = (step: number) => {
    const { left, top, width: wide, height } = viewport.getBoundingClientRect();
    const zoom = controller.getZoom();
    const middle = left + wide / 2 + controller.getCrop().x + zoom * unit();
    const send = (name: string, pointerId: number, apart: number) =>
      viewport.dispatchEvent(
        new PointerEvent(name, {
          bubbles: true,
          pointerId,
          pointerType: "touch",
          button: 0,
          clientX: middle + (pointerId === 2 ? -apart : apart),
          clientY: top + height / 2,
        }),
      );
    const apart = 60;
    const then = (apart * (zoom + step || leastPinch)) / zoom;
    for (const finger of [2, 3]) send("pointerdown", finger, apart);
    for (const finger of [2, 3]) send("pointermove", finger, then);
    for (const finger of [2, 3]) send("pointerup", finger, then);
  };
  const steps: Readonly<Record<string, () => unknown>> = {
    zoomIn: () => controller.zoomBy(1),
    zoomOut: () => controller.zoomBy(-1),
    pinchIn: () => pinch(1),
    pinchOut: () => pinch(-1),
    panLeft: () => controller.setCrop({ x: controller.getCrop().x - unit(), y: 0 }),
    panRight: () => controller.setCrop({ x: controller.getCrop().x + unit(), y: 0 }),
    turn: () => controller.setRotation(controller.getRotation() === 0 ? 90 : 0),
    resize: async () => {
      width = width === narrow ? narrow * 2 : narrow;
      host.style.width = `${width}px`;
      await page.isWide(width);
    },
    load_A: () => load("A"),
    load_B: () => load("B"),
    unload: () => image.dispatchEvent(new Event("error")),
    reset: () => controller.reset(),
  };
  return {
    leave: page.leave,
    take: async (action: string) => {
      told = 0;
      await steps[action]();
      flush();
    },
    shown: () => ({
      zoom: controller.zoom(),
      offset: controller.crop().x / unit(),
      turned: controller.rotation() !== 0,
      isShown: page.overlay.style.display !== "none",
      told,
    }),
  };
}

const placeShownIn = ({ zoom, offset, turned, image, told }: Vars) => ({
  zoom,
  offset,
  turned,
  isShown: image !== "none",
  told,
});

test.each(["own", "takes", "refuses"])(
  "every step the cropper place model takes, from every state, gives the zoom, the offset, the rotation and the callback the model says: %s",
  async (mode) => {
    const model = formalModels.imageCropperPlace;
    const graph = await modelGraph(model);
    const start = graph.initial.find(({ vars }) => stringIn(vars.mode, model) === mode);
    if (start === undefined) throw new Error(`no ${mode}`);
    const page = await placeIn(mode);
    const wrong: object[] = [];
    await takeEveryStep(graph, start, async (edge) => {
      await page.take(edge.label);
      const expected = placeShownIn(varsOf(graph, edge.to));
      const shown = page.shown();
      if (JSON.stringify(shown) !== JSON.stringify(expected)) {
        wrong.push({ from: varsOf(graph, edge.from), action: edge.label, shown, expected });
      }
    });
    page.leave();
    expect(wrong.slice(0, 3)).toEqual([]);
  },
);

const fingers: Readonly<Record<number, { type: string; x: number }>> = {
  1: { type: "mouse", x: 20 },
  2: { type: "touch", x: -40 },
  3: { type: "touch", x: 40 },
};

const near = 2;
const reaches = [20, 30] as const;

async function gestureIn(resizable: boolean) {
  const page = placed({ resizable, defaultZoom: 2, minZoom: 0.1 }, pictures.A);
  await page.isWide(narrow);
  const { controller, overlay, setDisabled, viewport } = page;
  viewport.setPointerCapture = vi.fn();
  const travelled = new Map<number, number>();
  const send = (name: string, pointerId: number, target: Element = viewport) => {
    const { left, top, width, height } = viewport.getBoundingClientRect();
    const { type, x } = fingers[pointerId];
    target.dispatchEvent(
      new PointerEvent(name, {
        bubbles: true,
        pointerId,
        pointerType: type,
        button: 0,
        clientX: left + width / 2 + x + (travelled.get(pointerId) ?? 0),
        clientY: top + height / 2,
      }),
    );
  };
  const key = (name: string) => {
    viewport.dispatchEvent(
      new KeyboardEvent("keydown", { key: name, shiftKey: true, bubbles: true }),
    );
    flush();
  };
  const startAgain = () => {
    controller.reset();
    flush();
    if (resizable) for (const name of ["{", "{", "ArrowRight", "ArrowDown"]) key(name);
  };
  const seen = () => ({
    zoom: controller.zoom(),
    corner: controller.cropSize()?.width,
    window: overlay.style.left,
    image: controller.crop().x,
  });
  const press = (pointer: number, from: Vars, to: Vars) => {
    const joins = stringIn(to.kind, "the test") === "pinch" ? to.secondMoves : to.firstMoves;
    if (from.kind !== to.kind) startAgain();
    const on = to.kind === "resize" ? page.corner() : joins === "window" ? overlay : viewport;
    travelled.set(pointer, 0);
    const before = seen();
    send("pointerdown", pointer, on);
    return before;
  };
  return {
    leave: page.leave,
    take: (action: string, from: Vars, to: Vars) => {
      const [kind, name] = action.split("_");
      const pointer = Number(name);
      const at = travelled.get(pointer) ?? 0;
      let before = seen();
      switch (kind) {
        case "press":
          if (from.kind === "none" || to.kind !== from.kind) before = press(pointer, from, to);
          else send("pointerdown", pointer);
          break;
        case "nudge":
          travelled.set(pointer, at % 10 === 0 ? at + near : at - near);
          send("pointermove", pointer);
          break;
        case "pull":
          travelled.set(pointer, at >= reaches[1] ? reaches[0] : reaches[1]);
          send("pointermove", pointer);
          break;
        case "release":
          send("pointerup", pointer);
          break;
        case "cancel":
          send("pointercancel", pointer);
          break;
        case "drop":
          setDisabled(true);
          flush();
          setDisabled(false);
      }
      flush();
      const after = seen();
      const does = (["zoom", "corner", "window", "image"] as const).find(
        (part) => before[part] !== after[part],
      );
      return { does: does ?? "nothing", active: viewport.hasAttribute("data-active") };
    },
  };
}

function gestureShownIn(to: Vars) {
  const tapped = to.resizable === true ? "window" : "image";
  return {
    does: to.does === "tap" ? tapped : to.does,
    active: to.kind === "drag" || to.kind === "pinch",
  };
}

test.each([false, true])(
  "every step the cropper gesture model takes, from every state, moves the image, the window or its corner, or zooms, as the model says: resizable %s",
  async (resizable) => {
    const graph = await modelGraph(formalModels.imageCropperGesture);
    const start = graph.initial.find(({ vars }) => vars.resizable === resizable);
    if (start === undefined) throw new Error("no start");
    const page = await gestureIn(resizable);
    const wrong: object[] = [];
    await takeEveryStep(graph, start, async (edge: GraphEdge) => {
      const [from, to] = [varsOf(graph, edge.from), varsOf(graph, edge.to)];
      const shown = page.take(edge.label, from, to);
      const expected = gestureShownIn(to);
      if (JSON.stringify(shown) !== JSON.stringify(expected)) {
        wrong.push({ from, action: edge.label, shown, expected });
      }
    });
    page.leave();
    expect(wrong.slice(0, 3)).toEqual([]);
  },
);
