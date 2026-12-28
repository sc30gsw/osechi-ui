import {
  createEffect,
  createMemo,
  createRenderEffect,
  createRoot,
  Errored,
  onCleanup,
} from "solid-js";
import { expect } from "vite-plus/test";
import { branch } from "#/spec/branch.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import {
  childOf,
  editedTextIn,
  inShadowOf,
  mouse,
  nativeDragStarts,
  nextReportedError,
  optionsThatLoad,
  placed,
  selectionStarts,
  touch,
  waitsForAnswerOf,
} from "#/spec/gestures.ts";
import type { FloatingWindowOptions } from "#/src/index.ts";

type Point = readonly [number, number];

const viewport = () => document.documentElement;

function press(target: Element, key: string, held: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key,
    ...held,
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  target.dispatchEvent(event);
  return event;
}

function floating(
  { library, mount, flush }: PrimitiveBrowserEnv,
  options: FloatingWindowOptions | (() => FloatingWindowOptions) = {},
  styles: Readonly<Record<string, string>> = {},
  element = placed({ position: "fixed", ...styles }),
) {
  const calls: string[] = [];
  const { ref, style, setPosition, isDragging } = mount(() =>
    library.createFloatingWindow({
      onPositionChange: ({ x, y }) => calls.push(`${x},${y}`),
      onDragStart: () => calls.push("start"),
      onDragEnd: () => calls.push("end"),
      ...(typeof options === "function" ? options() : options),
    }),
  );
  const show = () => {
    flush();
    Object.assign(element.style, style());
  };
  const leave = branch(() => ref(element));
  show();
  const placedCalls = calls.splice(0);
  const at = (): Point => {
    show();
    return [Number.parseFloat(String(style().left)), Number.parseFloat(String(style().top))];
  };
  const drag = (from: Point, to: Point, target: Element = element) => {
    mouse(target, "mousedown", from);
    show();
    mouse(document, "mousemove", to);
    show();
    mouse(document, "mouseup", to);
    show();
  };
  return {
    element,
    calls,
    placedCalls,
    ref,
    style,
    setPosition,
    isDragging,
    leave,
    at,
    drag,
    show,
  };
}

const corner = { initialPosition: { left: 20, top: 30 } };

export const createFloatingWindowSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createFloatingWindow.initial.edges",
      says: "starts at the edges initialPosition gives, left and top before right and bottom, and tells the position",
      status: "holds",
      env: "browser",
      check: (env) => {
        const near = floating(env, { initialPosition: { left: 20, top: 30, right: 1, bottom: 1 } });
        expect(near.style()).toEqual({
          left: "20px",
          top: "30px",
          right: "unset",
          bottom: "unset",
        });
        const far = floating(env, { initialPosition: { right: 20, bottom: 30 } });
        expect(far.at()).toEqual([viewport().clientWidth - 120, viewport().clientHeight - 80]);
        expect(near.placedCalls).toEqual(["20,30"]);
      },
    },
    {
      id: "createFloatingWindow.initial.styles",
      says: "starts where the element's own styles put it, without initialPosition",
      status: "holds",
      env: "browser",
      check: (env) => {
        expect(floating(env, {}, { left: "15px", top: "25px" }).at()).toEqual([15, 25]);
        const far = floating(env, {}, { right: "15px", bottom: "25px" });
        expect(far.at()).toEqual([viewport().clientWidth - 115, viewport().clientHeight - 75]);
      },
    },
    {
      id: "createFloatingWindow.initial.offset",
      says: "starts at constrainOffset when the styles put it at no distance from an edge",
      status: "holds",
      env: "browser",
      check: (env) => {
        const whole = { left: "0px", top: "0px", width: "100vw", height: "100vh" };
        const { at } = floating(env, { constrainOffset: 12 }, whole);
        expect(at()).toEqual([12, 12]);
      },
    },
    {
      id: "createFloatingWindow.initial.constrained",
      says: "starts inside the viewport with constrainToViewport, and outside it when asked without",
      status: "holds",
      env: "browser",
      check: (env) => {
        const initialPosition = { left: -50, top: 10_000 };
        const kept = floating(env, {
          initialPosition,
          constrainToViewport: true,
          constrainOffset: 10,
        });
        expect(kept.at()).toEqual([10, viewport().clientHeight - 60]);
        const free = floating(env, { initialPosition });
        expect(free.at()).toEqual([-50, 10_000]);
      },
    },
    {
      id: "createFloatingWindow.initial.read-once",
      says: "reads initialPosition once, so a change of it leaves the window where the user put it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [initialPosition, setInitialPosition] = env.createSignal({ left: 20, top: 30 });
        const { at, setPosition } = floating(env, { initialPosition });
        setPosition({ left: 70 });
        setInitialPosition({ left: 40, top: 30 });
        expect(at()).toEqual([70, 30]);
      },
    },
    {
      id: "createFloatingWindow.drag.moves",
      says: "follows the mouse from where it was pressed, tells each part, and ignores it once up",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, calls, at, isDragging, show } = floating(env, corner);
        mouse(element, "mousedown", [25, 40]);
        show();
        expect([isDragging(), at()]).toEqual([true, [20, 30]]);
        mouse(document, "mousemove", [125, 60]);
        expect(at()).toEqual([120, 50]);
        mouse(document, "mousemove", [135, 60]);
        mouse(document, "mouseup", [135, 60]);
        show();
        mouse(document, "mousemove", [300, 300]);
        mouse(document, "mouseup", [300, 300]);
        expect([isDragging(), at()]).toEqual([false, [130, 50]]);
        expect(calls).toEqual(["start", "120,50", "130,50", "end"]);
      },
    },
    {
      id: "createFloatingWindow.drag.touch",
      says: "follows a finger, whose moves do not scroll the page, until it lifts or is cancelled",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, calls, at, isDragging, show } = floating(env, corner);
        for (const end of ["touchend", "touchcancel"]) {
          const [left, top] = at();
          touch(element, "touchstart", [[left + 5, top + 5]]);
          const move = touch(element, "touchmove", [[left + 15, top + 5]]);
          show();
          expect([move.defaultPrevented, isDragging()]).toEqual([true, true]);
          touch(element, end, []);
          show();
          expect(isDragging()).toBe(false);
        }
        expect(calls).toEqual(["start", "30,30", "end", "start", "40,30", "end"]);
      },
    },
    {
      id: "createFloatingWindow.drag.no-touch",
      says: "changes nothing for a touch event that names no finger",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, calls, at } = floating(env, corner);
        touch(element, "touchstart", []);
        expect(calls).toEqual([]);
        touch(element, "touchstart", [[25, 35]]);
        touch(element, "touchmove", []);
        expect([calls, at()]).toEqual([["start"], [20, 30]]);
      },
    },
    {
      id: "createFloatingWindow.drag.second-finger",
      says: "ignores a second press during a drag, which goes on from the first, and ends it when any finger lifts",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, calls, isDragging, show } = floating(env, corner);
        const both: Point[] = [
          [25, 35],
          [60, 40],
        ];
        touch(element, "touchstart", [[25, 35]]);
        touch(element, "touchstart", both);
        touch(element, "touchmove", both);
        touch(element, "touchend", [[25, 35]]);
        show();
        touch(element, "touchmove", [[90, 90]]);
        expect(isDragging()).toBe(false);
        expect(calls).toEqual(["start", "20,30", "end"]);
        calls.length = 0;
        mouse(element, "mousedown", [25, 35]);
        mouse(element, "mousedown", [60, 40]);
        mouse(document, "mousemove", [70, 40]);
        mouse(document, "mouseup");
        expect(calls).toEqual(["start", "65,35", "end"]);
      },
    },
    {
      id: "createFloatingWindow.drag.touched-part-removed",
      says: "ends a drag when the finger lifts or is cancelled after the part it touched left the page, and takes the next press",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, calls, isDragging, show } = floating(env, corner);
        for (const end of ["touchend", "touchcancel"]) {
          for (const part of [childOf(element, "span"), inShadowOf(childOf(element, "div"))]) {
            calls.length = 0;
            touch(part, "touchstart", [[25, 35]]);
            part.remove();
            touch(part, end, []);
            show();
            expect([isDragging(), calls]).toEqual([false, ["start", "end"]]);
          }
        }
      },
    },
    {
      id: "createFloatingWindow.drag.other-button",
      says: "starts for the primary mouse button alone",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, calls, isDragging, show } = floating(env, corner);
        mouse(element, "mousedown", [25, 35], 2);
        show();
        expect([isDragging(), calls]).toEqual([false, []]);
      },
    },
    {
      id: "createFloatingWindow.drag.default-prevented",
      says: "prevents the default of each move of a drag, and of no other",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element } = floating(env, corner);
        const before = mouse(document, "mousemove").defaultPrevented;
        const press = mouse(element, "mousedown", [25, 35]).defaultPrevented;
        const during = mouse(document, "mousemove").defaultPrevented;
        mouse(document, "mouseup");
        const after = mouse(document, "mousemove").defaultPrevented;
        expect([before, press, during, after]).toEqual([false, false, true, false]);
      },
    },
    {
      id: "createFloatingWindow.drag.not-cancelable",
      says: "follows a move that is not cancelable, and does not ask to prevent its default",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, calls } = floating(env, corner);
        const asked: string[] = [];
        mouse(element, "mousedown", [25, 35]);
        const move = new MouseEvent("mousemove", { clientX: 35, clientY: 35 });
        move.preventDefault = () => asked.push("preventDefault");
        document.dispatchEvent(move);
        mouse(document, "mouseup");
        expect([calls, asked]).toEqual([["start", "30,30", "end"], []]);
      },
    },
    {
      id: "createFloatingWindow.selection.held",
      says: "stops text from being selected during a drag, but in a field, and lets it after",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element } = floating(env, corner);
        const field = childOf(element, "input");
        const edited = editedTextIn(element);
        const starts = () => [element, field, edited].map(selectionStarts);
        mouse(element, "mousedown", [25, 35]);
        const during = starts();
        mouse(document, "mouseup");
        expect([during, starts()]).toEqual([
          [false, true, true],
          [true, true, true],
        ]);
        expect(document.body.getAttribute("style")).toBe(null);
      },
    },
    {
      id: "createFloatingWindow.selection.shadow-root",
      says: "stops text from being selected in the shadow root around the window and in one inside it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const element = inShadowOf(placed());
        element.style.position = "fixed";
        const inner = inShadowOf(childOf(element, "div"));
        floating(env, corner, {}, element);
        const starts = () => [element, inner].map(selectionStarts);
        mouse(inner, "mousedown", [25, 35]);
        const during = starts();
        mouse(document, "mouseup");
        expect([during, starts()]).toEqual([
          [false, false],
          [true, true],
        ]);
      },
    },
    {
      id: "createFloatingWindow.options.loading",
      says: "drags by the defaults while its options load, and takes them once loaded",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { later, load } = optionsThatLoad(env.flush);
        const { calls, at, drag, setPosition } = floating(env, () => ({
          ...corner,
          axis: later("x" as const),
          constrainOffset: later(10),
          constrainToViewport: later(true),
          dragHandleSelector: later(".bar"),
          enabled: later(true),
          excludeDragHandleSelector: later("button"),
        }));
        drag([25, 35], [-75, 45]);
        expect(calls).toEqual(["start", "-80,40", "end"]);
        setPosition({ top: 50 });
        calls.length = 0;
        await load();
        expect([at(), calls]).toEqual([[10, 50], ["10,50"]]);
        drag([25, 55], [35, 65]);
        expect(calls).toEqual(["10,50"]);
      },
    },
    {
      id: "createFloatingWindow.initial.loading",
      says: "has no place while initialPosition loads, then starts there and takes the setPosition of the meantime, with its owner run once",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { later, load } = optionsThatLoad(env.flush);
        const runs: string[] = [];
        const { calls, style, setPosition, at, drag } = floating(env, () => {
          runs.push("run");
          return { initialPosition: later({ left: 40, top: 60 }) };
        });
        setPosition({ left: 5 });
        drag([1, 1], [9, 9]);
        expect([style(), calls]).toEqual([{}, []]);
        await load();
        expect([at(), calls]).toEqual([
          [5, 60],
          ["40,60", "5,60"],
        ]);
        drag([10, 65], [20, 65]);
        expect([calls.slice(2), runs]).toEqual([["start", "15,60", "end"], ["run"]]);
      },
    },
    {
      id: "createFloatingWindow.callbacks.untracked",
      says: "lets onPositionChange read signals when an effect calls setPosition",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [step] = env.createSignal(8);
        const read: number[] = [];
        const { setPosition } = floating(env, {
          ...corner,
          onPositionChange: () => read.push(step()),
        });
        read.length = 0;
        env.mount(() =>
          createEffect(
            () => undefined,
            () => {
              setPosition({ left: 50 });
            },
          ),
        );
        env.flush();
        expect(read).toEqual([8]);
      },
    },
    {
      id: "createFloatingWindow.selection.native-drag",
      says: "stops the browser's own drag of selected text, an image or a link during a drag, and lets it after",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element } = floating(env, corner);
        const image = childOf(element, "img");
        mouse(element, "mousedown", [25, 35]);
        const during = nativeDragStarts(image);
        mouse(document, "mouseup");
        expect([during, nativeDragStarts(image)]).toEqual([false, true]);
      },
    },
    {
      id: "createFloatingWindow.constrain.drag",
      says: "keeps a drag inside the viewport, constrainOffset from each edge",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { calls, drag } = floating(env, {
          ...corner,
          constrainToViewport: true,
          constrainOffset: 10,
        });
        drag([25, 35], [-500, -500]);
        drag([15, 15], [9000, 9000]);
        const [right, bottom] = [viewport().clientWidth - 110, viewport().clientHeight - 60];
        expect(calls).toEqual(["start", "10,10", "end", "start", `${right},${bottom}`, "end"]);
      },
    },
    {
      id: "createFloatingWindow.constrain.off",
      says: "lets a drag leave the viewport without constrainToViewport, whatever constrainOffset is",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { at, drag } = floating(env, { ...corner, constrainOffset: 10 });
        drag([25, 35], [-75, -65]);
        expect(at()).toEqual([-80, -70]);
      },
    },
    {
      id: "createFloatingWindow.constrain.larger-than-the-viewport",
      says: "keeps the left and top edges inside when the window is larger than the viewport",
      status: "holds",
      env: "browser",
      check: (env) => {
        const width = viewport().clientWidth + 40;
        const { at, setPosition } = floating(
          env,
          { ...corner, constrainToViewport: true, constrainOffset: 10 },
          { width: `${width}px` },
        );
        expect(at()).toEqual([10, 30]);
        setPosition({ right: 0 });
        expect(at()).toEqual([10, 30]);
      },
    },
    {
      id: "createFloatingWindow.constrain.size-changes",
      says: "comes back inside when it grows past an edge, and tells its new position",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const initialPosition = { right: 0, bottom: 0 };
        const { element, calls, style } = floating(env, {
          initialPosition,
          constrainToViewport: true,
        });
        element.style.width = "160px";
        await expect
          .poll(() => {
            env.flush();
            return style().left;
          }, env.engineWait)
          .toBe(`${viewport().clientWidth - 160}px`);
        expect(calls).toEqual([`${viewport().clientWidth - 160},${viewport().clientHeight - 50}`]);
      },
    },
    {
      id: "createFloatingWindow.constrain.late-element",
      says: "keeps an element that its ref gets later inside when that one grows",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { ref, style } = floating(env, {
          initialPosition: { right: 0, bottom: 0 },
          constrainToViewport: true,
        });
        const next = placed({ position: "fixed" });
        ref(next);
        env.flush();
        next.style.width = "160px";
        await expect
          .poll(() => {
            env.flush();
            return style().left;
          }, env.engineWait)
          .toBe(`${viewport().clientWidth - 160}px`);
      },
    },
    {
      id: "createFloatingWindow.constrain.changes",
      says: "comes inside from where it is when a constraint changes, tells its new position, and keeps a drag going",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [constrainToViewport, setConstrained] = env.createSignal(false);
        const [constrainOffset, setOffset] = env.createSignal(5);
        const { element, calls, at, show } = floating(env, {
          ...corner,
          constrainToViewport,
          constrainOffset,
        });
        mouse(element, "mousedown", [25, 35]);
        mouse(document, "mousemove", [-75, 65]);
        expect(at()).toEqual([-80, 60]);
        setConstrained(true);
        expect(at()).toEqual([5, 60]);
        setOffset(10);
        expect(at()).toEqual([10, 60]);
        mouse(document, "mousemove", [45, 65]);
        mouse(document, "mouseup");
        show();
        setConstrained(false);
        expect(at()).toEqual([40, 60]);
        expect(calls).toEqual(["start", "-80,60", "5,60", "10,60", "40,60", "end"]);
      },
    },
    {
      id: "createFloatingWindow.constrain.viewport-resize",
      says: "comes back inside when the viewport shrinks, and tells its new position only when it had to move",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { calls, at, setPosition } = floating(env, {
          ...corner,
          constrainToViewport: true,
          constrainOffset: 10,
        });
        const free = floating(env, { initialPosition: { left: 200, top: 30 } });
        setPosition({ left: 200 });
        calls.length = 0;
        const resizeTo = (width: number) => {
          const restore = env.replaced(viewport(), "clientWidth", width);
          window.dispatchEvent(new Event("resize"));
          restore();
        };
        resizeTo(310);
        expect(calls).toEqual([]);
        resizeTo(260);
        expect([at(), calls]).toEqual([[150, 30], ["150,30"]]);
        expect(free.calls).toEqual([]);
        env.unmount();
        resizeTo(120);
        expect(calls).toEqual(["150,30"]);
      },
    },
    {
      id: "createFloatingWindow.constrain.scrollbar",
      says: "leaves the page's scrollbar out of the viewport, for a constraint and for right and bottom, also when it appears with no resize of the browser's window",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, setPosition } = floating(env, { ...corner, constrainToViewport: true });
        const inside = viewport().clientWidth - 15;
        const restore = env.replaced(viewport(), "clientWidth", inside);
        setPosition({ left: 10_000 });
        setPosition({ right: 9 });
        restore();
        expect(calls).toEqual([`${inside - 100},30`, `${inside - 109},30`]);

        setPosition({ right: 0 });
        calls.length = 0;
        const appear = env.replaced(viewport(), "clientWidth", inside);
        const content = document.createElement("div");
        content.style.height = "5000px";
        document.body.append(content);
        await expect.poll(() => calls, env.engineWait).toEqual([`${inside - 100},30`]);
        appear();
      },
    },
    {
      id: "createFloatingWindow.keyboard.arrows",
      says: "moves by 10 pixels at an arrow key and by 50 with Shift, tells each move, and leaves other keys, and an arrow with Alt, Ctrl or Meta, to the browser",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, calls } = floating(env, corner);
        const prevented = [
          press(element, "ArrowRight"),
          press(element, "ArrowDown", { shiftKey: true }),
          press(element, "ArrowLeft", { shiftKey: true }),
          press(element, "ArrowUp"),
          press(element, "Enter"),
          press(element, "ArrowLeft", { altKey: true }),
          press(element, "ArrowLeft", { ctrlKey: true }),
          press(element, "ArrowLeft", { metaKey: true }),
        ].map((event) => event.defaultPrevented);
        expect(prevented).toEqual([true, true, true, true, false, false, false, false]);
        expect(calls).toEqual(["30,30", "30,80", "-20,80", "-20,70"]);
      },
    },
    {
      id: "createFloatingWindow.keyboard.inside",
      says: "leaves an arrow key pressed in a part of the window, also in its own open shadow root, to that part",
      status: "holds",
      env: "browser",
      check: (env) => {
        const element = placed({ position: "fixed" });
        const parts = [childOf(element, "input"), inShadowOf(element)];
        const { calls } = floating(env, corner, {}, element);
        expect(parts.map((part) => press(part, "ArrowRight").defaultPrevented)).toEqual([
          false,
          false,
        ]);
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createFloatingWindow.keyboard.options",
      says: "keeps the arrow keys to its axis and inside the viewport, and off while enabled is false",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [enabled, setEnabled] = env.createSignal(true);
        const { element, calls, show } = floating(env, {
          ...corner,
          axis: "x",
          constrainToViewport: true,
          enabled,
        });
        press(element, "ArrowLeft", { shiftKey: true });
        press(element, "ArrowDown");
        expect(calls).toEqual(["0,30", "0,30"]);
        setEnabled(false);
        show();
        expect(press(element, "ArrowRight").defaultPrevented).toBe(false);
        expect(calls).toEqual(["0,30", "0,30"]);
      },
    },
    {
      id: "createFloatingWindow.axis.one",
      says: "moves along its axis alone in a drag, and along both with setPosition",
      status: "holds",
      env: "browser",
      check: (env) => {
        const across = floating(env, { ...corner, axis: "x" });
        across.drag([25, 35], [65, 95]);
        expect(across.at()).toEqual([60, 30]);
        across.setPosition({ top: 5 });
        expect(across.at()).toEqual([60, 5]);
        const down = floating(env, { ...corner, axis: "y" });
        down.drag([25, 35], [65, 95]);
        expect(down.at()).toEqual([20, 90]);
      },
    },
    {
      id: "createFloatingWindow.axis.viewport-shrinks",
      says: "brings the axis a drag holds inside too, after the viewport shrank",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { calls, drag } = floating(env, {
          ...corner,
          axis: "x",
          constrainToViewport: true,
        });
        const restore = env.replaced(viewport(), "clientHeight", 70);
        try {
          drag([25, 35], [35, 35]);
        } finally {
          restore();
        }
        expect(calls).toEqual(["start", "30,20", "end"]);
      },
    },
    {
      id: "createFloatingWindow.handle.selector",
      says: "starts a drag on an element that dragHandleSelector names or inside it, and nowhere else",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, calls, drag } = floating(env, { ...corner, dragHandleSelector: ".bar" });
        const body = childOf(element, "p");
        const bars = [childOf(element, "div", "bar"), childOf(element, "div", "bar")];
        const title = childOf(bars[1], "span");
        drag([25, 35], [35, 35], element);
        drag([25, 35], [35, 35], body);
        expect(calls).toEqual([]);
        drag([25, 35], [35, 35], bars[0]);
        drag([35, 35], [45, 35], title);
        expect(calls).toEqual(["start", "30,30", "end", "start", "40,30", "end"]);
      },
    },
    {
      id: "createFloatingWindow.handle.excluded",
      says: "starts no drag on what excludeDragHandleSelector names, with a handle and without",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const dragHandleSelector of [undefined, ".bar"]) {
          const { element, calls, drag } = floating(env, {
            ...corner,
            dragHandleSelector,
            excludeDragHandleSelector: "button",
          });
          const bar = childOf(element, "div", "bar");
          const icon = childOf(childOf(bar, "button"), "i");
          drag([25, 35], [35, 35], icon);
          expect(calls).toEqual([]);
          drag([25, 35], [35, 35], bar);
          expect(calls).toEqual(["start", "30,30", "end"]);
        }
      },
    },
    {
      id: "createFloatingWindow.handle.live",
      says: "reads both selectors when a press starts",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [dragHandleSelector, setHandle] = env.createSignal(".bar");
        const [excludeDragHandleSelector, setExcluded] = env.createSignal("button");
        const { element, calls, drag } = floating(env, {
          ...corner,
          dragHandleSelector,
          excludeDragHandleSelector,
        });
        const icon = childOf(element, "button");
        setHandle("button");
        setExcluded("p");
        env.flush();
        drag([25, 35], [35, 35], icon);
        expect(calls).toEqual(["start", "30,30", "end"]);
      },
    },
    {
      id: "createFloatingWindow.enabled.off",
      says: "starts no drag while enabled is false, ends one when it turns false, with onDragEnd a microtask later, and still takes setPosition",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [enabled, setEnabled] = env.createSignal(false);
        const { element, calls, drag, setPosition, isDragging, show } = floating(env, {
          ...corner,
          enabled,
        });
        drag([25, 35], [35, 35]);
        expect(calls).toEqual([]);
        setPosition({ left: 25 });
        setEnabled(true);
        show();
        mouse(element, "mousedown", [30, 35]);
        setEnabled(false);
        show();
        expect([isDragging(), selectionStarts(element)]).toEqual([false, true]);
        await Promise.resolve();
        expect(calls).toEqual(["25,30", "start", "end"]);
        mouse(document, "mousemove", [40, 35]);
        mouse(document, "mouseup");
        expect(calls).toEqual(["25,30", "start", "end"]);
      },
    },
    {
      id: "createFloatingWindow.enabled.off-as-it-starts",
      says: "calls neither onDragStart nor onDragEnd when an effect on isDragging turns enabled off",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [enabled, setEnabled] = env.createSignal(true);
        const { element, calls, isDragging } = floating(env, { ...corner, enabled });
        env.mount(() =>
          createEffect(isDragging, (dragging) => {
            if (dragging) setEnabled(false);
          }),
        );
        env.flush();
        mouse(element, "mousedown", [25, 35]);
        env.flush();
        await Promise.resolve();
        expect([isDragging(), calls]).toEqual([false, []]);
      },
    },
    {
      id: "createFloatingWindow.options.live-in-a-drag",
      says: "takes a change of its options during a drag, and the drag goes on",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [axis, setAxis] = env.createSignal<"x" | "y">("x");
        const { element, calls, show } = floating(env, { ...corner, axis });
        mouse(element, "mousedown", [25, 35]);
        mouse(document, "mousemove", [35, 45]);
        setAxis("y");
        show();
        mouse(document, "mousemove", [45, 55]);
        mouse(document, "mouseup");
        expect(calls).toEqual(["start", "30,30", "30,50", "end"]);
      },
    },
    {
      id: "createFloatingWindow.set-position.edges",
      says: "moves to the edges it is given, keeps the axis it is not given, and tells the position",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { calls, setPosition, show } = floating(env, corner);
        for (const edges of [
          { left: 50 },
          { top: 60 },
          { right: 10 },
          { bottom: 10 },
          { left: 0, right: 5, top: 0, bottom: 5 },
          {},
        ]) {
          setPosition(edges);
          show();
        }
        const [right, bottom] = [viewport().clientWidth - 110, viewport().clientHeight - 60];
        expect(calls).toEqual([
          "50,30",
          "50,60",
          `${right},60`,
          `${right},${bottom}`,
          "0,0",
          "0,0",
        ]);
      },
    },
    {
      id: "createFloatingWindow.set-position.constrained",
      says: "keeps setPosition inside the viewport with constrainToViewport",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { calls, setPosition } = floating(env, {
          ...corner,
          constrainToViewport: true,
          constrainOffset: 10,
        });
        setPosition({ left: -40, bottom: -40 });
        expect(calls).toEqual([`10,${viewport().clientHeight - 60}`]);
      },
    },
    {
      id: "createFloatingWindow.set-position.without-an-element",
      says: "does nothing before its ref has an element, and after the element is gone",
      status: "holds",
      env: "browser",
      check: (env) => {
        const calls: unknown[] = [];
        const { style, setPosition } = env.mount(() =>
          env.library.createFloatingWindow({ onPositionChange: (at) => calls.push(at) }),
        );
        setPosition({ left: 5 });
        env.flush();
        const gone = floating(env, corner);
        gone.leave();
        env.flush();
        gone.setPosition({ left: 5 });
        expect([style(), calls, gone.calls]).toEqual([{}, [], []]);
      },
    },
    {
      id: "createFloatingWindow.set-position.callback-throws",
      says: "still drags an element that took the place of another when onPositionChange throws at a waiting setPosition",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const broken = new Error("the page's callback");
        const heard: number[] = [];
        const next = placed({ position: "fixed", left: "100px", top: "120px" });
        const { ref, setPosition, isDragging } = floating(env, {
          onPositionChange: ({ x }) => {
            heard.push(x);
            if (x === 60) throw broken;
          },
        });
        heard.length = 0;
        const reported = nextReportedError();
        branch(() => ref(next));
        env.flush();
        setPosition({ left: 60 });
        expect(await reported).toBe(broken);
        env.flush();
        mouse(next, "mousedown", [105, 125]);
        env.flush();
        expect(isDragging()).toBe(true);
        mouse(document, "mousemove", [115, 125]);
        mouse(document, "mouseup", [115, 125]);
        expect(heard).toEqual([100, 60, 110]);
      },
    },
    {
      id: "createFloatingWindow.first-place.callback-closes",
      says: "lets go of a window that onPositionChange disposes, or takes off the page, as it is placed",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { library, mount, unmount, flush } = env;
        const calls: string[] = [];
        const late = placed({ position: "fixed", left: "100px", top: "120px" });
        const disposed = mount(() =>
          library.createFloatingWindow({
            onPositionChange: ({ x, y }) => {
              calls.push(`${x},${y}`);
              unmount();
            },
          }),
        );
        flush();
        disposed.ref(late);
        disposed.setPosition({ left: 5 });
        flush();
        press(late, "ArrowRight");
        window.dispatchEvent(new Event("resize"));
        expect(calls).toEqual(["100,120"]);

        const closing: { leave?: () => void } = {};
        const closed = mount(() =>
          library.createFloatingWindow({
            constrainToViewport: true,
            onPositionChange: ({ x, y }) => {
              calls.push(`${x},${y}`);
              closing.leave?.();
              flush();
            },
          }),
        );
        flush();
        branch(() => closed.ref(late));
        flush();
        const next = placed({ position: "fixed", left: "300px", top: "120px" });
        closing.leave = branch(() => closed.ref(next));
        flush();
        await expect.poll(() => calls.length, env.engineWait).toBe(3);
        closed.setPosition({ left: 5 });
        const restore = env.replaced(viewport(), "clientWidth", 60);
        window.dispatchEvent(new Event("resize"));
        restore();
        press(next, "ArrowRight");
        expect(calls).toEqual(["100,120", "100,120", "300,120"]);
      },
    },
    {
      id: "createFloatingWindow.first-place.callback-throws",
      says: "leaves a first element alone when onPositionChange throws as the window is placed",
      status: "holds",
      env: "browser",
      check: ({ library, mount, unmount, flush, createSignal }) => {
        const broken = new Error("the page's callback");
        const calls: string[] = [];
        const element = placed({ position: "fixed", left: "100px", top: "120px" });
        const [opened, setOpened] = createSignal(false);
        mount(() => {
          const boundary = createMemo(() =>
            Errored({
              fallback: (error) => {
                calls.push(String(error()));
                return "caught";
              },
              get children() {
                const { ref, setPosition } = library.createFloatingWindow({
                  onPositionChange: () => {
                    throw broken;
                  },
                  onDragStart: () => calls.push("start"),
                });
                createRenderEffect(opened, (open) => {
                  if (!open) return;
                  ref(element);
                  setPosition({ left: 60 });
                });
                return "window";
              },
            }),
          );
          createRenderEffect(boundary, () => undefined);
        });
        setOpened(true);
        flush();
        mouse(element, "mousedown", [105, 125]);
        flush();
        expect([calls, selectionStarts(element)]).toEqual([[String(broken)], true]);
        unmount();
        mouse(element, "mousedown", [105, 125]);
        expect(calls).toEqual([String(broken)]);
      },
    },
    {
      id: "createFloatingWindow.set-position.from-an-effect",
      says: "takes each setPosition of an effect of the update that rendered the window, one after the other",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [opened, setOpened] = env.createSignal(false);
        const element = placed({ position: "fixed", left: "1px", top: "1px" });
        element.remove();
        const calls: string[] = [];
        const { style } = env.mount(() => {
          const floating = env.library.createFloatingWindow({
            onPositionChange: ({ x, y }) => calls.push(`${x},${y}`),
          });
          createEffect(opened, (open) => {
            if (!open) return;
            floating.setPosition({ left: 77 });
            floating.setPosition({ top: 33 });
          });
          createRenderEffect(opened, (open) => {
            if (!open) return;
            document.body.append(element);
            floating.ref(element);
          });
          return floating;
        });
        env.flush();
        setOpened(true);
        env.flush();
        expect(calls).toEqual(["1,1", "77,1", "77,33"]);
        expect(style()).toMatchObject({ left: "77px", top: "33px" });
      },
    },
    {
      id: "createFloatingWindow.drag.async-work",
      says: "follows the pointer and comes to rest at once when a callback starts async work",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [left, setLeft] = env.createSignal(0);
        const { element, at, isDragging } = floating(env, {
          ...corner,
          onPositionChange: ({ x }) => setLeft(x),
          onDragEnd: () => setLeft(0),
        });
        env.mount(() => waitsForAnswerOf(left));
        env.flush();
        mouse(element, "mousedown", [25, 35]);
        mouse(document, "mousemove", [35, 35]);
        const first = at();
        mouse(document, "mousemove", [45, 35]);
        const second = at();
        mouse(document, "mouseup");
        env.flush();
        expect([first, second, isDragging()]).toEqual([[30, 30], [40, 30], false]);
      },
    },
    {
      id: "createFloatingWindow.ref.moves",
      says: "starts anew at initialPosition on the element its ref moves to, and lets go of the one before",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { calls, ref, at, drag, setPosition } = floating(env, corner);
        const next = placed({ position: "fixed", left: "20px", top: "30px" });
        setPosition({ left: 90 });
        ref(next);
        expect(at()).toEqual([20, 30]);
        calls.length = 0;
        drag([95, 35], [105, 35]);
        expect(calls).toEqual([]);
        drag([25, 35], [35, 35], next);
        expect(calls).toEqual(["start", "30,30", "end"]);
      },
    },
    {
      id: "createFloatingWindow.ref.replaced",
      says: "starts an element that takes the place of another in one update where its own styles put it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const first = { element: placed({ position: "fixed" }), left: "10px", top: "20px" };
        const next = { element: placed({ position: "fixed" }), left: "100px", top: "120px" };
        const [shown, setShown] = env.createSignal(first);
        const { style, setPosition } = env.mount(() => {
          const floating = env.library.createFloatingWindow();
          createRenderEffect(
            () => ({ ...shown(), style: floating.style() }),
            ({ element, left, top, style }) => {
              Object.assign(element.style, { left, top }, style);
              floating.ref(element);
            },
          );
          return floating;
        });
        env.flush();
        setPosition({ left: 50 });
        env.flush();
        expect(style()).toMatchObject({ left: "50px", top: "20px" });
        setShown(next);
        env.flush();
        await Promise.resolve();
        env.flush();
        expect(style()).toMatchObject({ left: "100px", top: "120px" });
      },
    },
    {
      id: "createFloatingWindow.ref.stopped",
      says: "hears a mouse whose events a widget inside stops",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, calls } = floating(env, corner);
        const widget = childOf(element, "span");
        for (const [type, at] of [
          ["mousedown", [25, 35]],
          ["mousemove", [35, 35]],
          ["mouseup", [35, 35]],
        ] as const) {
          widget.addEventListener(type, (event) => event.stopPropagation());
          mouse(widget, type, at);
        }
        expect(calls).toEqual(["start", "30,30", "end"]);
      },
    },
    {
      id: "createFloatingWindow.ref.element-removed",
      says: "ends a drag when the branch that rendered its element is gone, and calls onDragEnd once, a microtask later",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, calls, isDragging, style, leave } = floating(env, corner);
        mouse(element, "mousedown", [25, 35]);
        env.flush();
        expect(isDragging()).toBe(true);
        leave();
        env.flush();
        await Promise.resolve();
        mouse(document, "mousemove", [35, 35]);
        mouse(document, "mouseup");
        expect([isDragging(), style(), calls]).toEqual([false, {}, ["start", "end"]]);
        expect(selectionStarts(element)).toBe(true);
      },
    },
    {
      id: "createFloatingWindow.lifecycle.dispose",
      says: "ends a drag when its owner is disposed, calls onDragEnd a microtask later, and nothing after",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, calls, isDragging, setPosition } = floating(env, corner);
        mouse(element, "mousedown", [25, 35]);
        env.unmount();
        env.flush();
        expect(calls).toEqual(["start"]);
        await Promise.resolve();
        mouse(document, "mousemove", [35, 35]);
        mouse(document, "mouseup");
        mouse(element, "mousedown", [25, 35]);
        setPosition({ left: 0 });
        expect([isDragging(), calls]).toEqual([false, ["start", "end"]]);
        expect(selectionStarts(element)).toBe(true);
      },
    },
    {
      id: "createFloatingWindow.lifecycle.disposing",
      says: "reads no option and calls nothing for a press or a setPosition while its owner is being disposed",
      status: "holds",
      env: "browser",
      check: (env) => {
        const element = placed({ position: "fixed" });
        const heard: string[] = [];
        const ref = env.mount(() => {
          const { ref: given, setPosition } = env.library.createFloatingWindow({
            get enabled() {
              heard.push("enabled");
              return true;
            },
            onDragStart: () => heard.push("start"),
            onPositionChange: () => heard.push("position"),
          });
          onCleanup(() => {
            mouse(element, "mousedown");
            setPosition({ left: 5 });
          });
          return given;
        });
        ref(element);
        env.flush();
        heard.length = 0;
        env.unmount();
        expect(heard).toEqual([]);
      },
    },
    {
      id: "createFloatingWindow.lifecycle.stopped-by-dragging",
      says: "calls nothing more when an effect on isDragging disposes its owner",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const element = placed({ position: "fixed" });
        const calls: string[] = [];
        const { ref, isDragging, dispose } = createRoot((dispose) => ({
          ...env.library.createFloatingWindow({
            onDragStart: () => calls.push("start"),
            onDragEnd: () => calls.push("end"),
          }),
          dispose,
        }));
        ref(element);
        env.flush();
        env.mount(() =>
          createEffect(isDragging, (dragging) => {
            if (dragging) dispose();
          }),
        );
        env.flush();
        mouse(element, "mousedown", [25, 35]);
        await Promise.resolve();
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createFloatingWindow.lifecycle.closed-by-the-release",
      says: "calls onDragEnd once when an effect on isDragging unmounts the element or disposes the owner as the drag ends",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const closes of ["element", "owner"] as const) {
          const element = placed({ position: "fixed" });
          const calls: string[] = [];
          const { ref, isDragging, dispose } = createRoot((dispose) => ({
            ...env.library.createFloatingWindow({
              onDragStart: () => calls.push("start"),
              onDragEnd: () => calls.push("end"),
            }),
            dispose,
          }));
          const leave = branch(() => ref(element));
          env.flush();
          const close = { element: leave, owner: dispose }[closes];
          env.mount(() =>
            createEffect(isDragging, (dragging) => {
              if (!dragging && calls.length > 0) close();
            }),
          );
          env.flush();
          mouse(element, "mousedown", [25, 35]);
          mouse(document, "mouseup", [25, 35]);
          await Promise.resolve();
          mouse(element, "mousedown", [25, 35]);
          mouse(document, "mouseup", [25, 35]);
          expect([closes, calls]).toEqual([closes, ["start", "end"]]);
          dispose();
        }
      },
    },
    {
      id: "createFloatingWindow.server.initial-value",
      says: "gives no style and is not dragged on the server, and reads no browser global there",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const read: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const { style, isDragging } = library.createFloatingWindow({
              initialPosition: { left: 5 },
            });
            read.push(style(), isDragging());
            return "";
          });
        });
        expect([touched, read]).toEqual([[], [{}, false]]);
      },
    },
  ],
};
