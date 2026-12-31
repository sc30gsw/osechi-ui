import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, keyOf, numberIn, stringIn } from "../../../scripts/formal/tla-value.ts";
import { childOf, mouse, placed } from "#/spec/gestures.ts";
import { createFloatingWindow } from "#/src/index.ts";
import { flush, mount, watch } from "#/tests/support/browser-harness.ts";
import { box, engineWait } from "#/tests/support/dom.ts";
import { fakeObserver } from "#/tests/support/fake-observer.ts";
import { modelGraph, takeEveryStep, varsOf } from "#/tests/support/model-graph.ts";
import { replaced } from "#/tests/support/replace.ts";

test("a real mouse that drags the window moves it by as much as the mouse moved, from where it was pressed", async () => {
  const calls: string[] = [];
  const element = placed({ position: "fixed" });
  const target = box("a place to drop it");
  Object.assign(target.style, { position: "fixed", left: "200px", top: "200px" });
  const { ref, style } = mount(() => {
    const floating = createFloatingWindow({
      initialPosition: { left: 10, top: 10 },
      onDragStart: () => calls.push("start"),
      onDragEnd: () => calls.push("end"),
    });
    watch(() => Object.assign(element.style, floating.style()));
    return floating;
  });
  ref(element);
  flush();
  const down = { x: 5, y: 5 };

  await userEvent.dragAndDrop(element, target, { sourcePosition: down, targetPosition: down });
  await expect.poll(() => calls, engineWait).toEqual(["start", "end"]);
  expect(style()).toMatchObject({ left: "200px", top: "200px" });
});

test("without options the window follows a drag and an arrow key", () => {
  const element = placed({ position: "fixed", left: "20px", top: "30px" });
  const { ref, style } = mount(() => createFloatingWindow());
  ref(element);
  flush();

  mouse(element, "mousedown", [25, 35]);
  mouse(document, "mousemove", [65, 85]);
  mouse(document, "mouseup", [65, 85]);
  flush();
  expect(style()).toMatchObject({ left: "60px", top: "80px" });
  element.tabIndex = 0;
  element.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  flush();
  expect(style()).toMatchObject({ left: "60px", top: "90px" });
});

test("a constrained window that grows stays inside the viewport", async () => {
  const element = placed({ position: "fixed" });
  const right = window.innerWidth - 100;
  const { ref, style } = mount(() => {
    const floating = createFloatingWindow({
      initialPosition: { left: right, top: 0 },
      constrainToViewport: true,
    });
    watch(() => Object.assign(element.style, floating.style()));
    return floating;
  });
  ref(element);
  flush();
  expect(style().left).toBe(`${right}px`);

  element.style.width = "250px";
  await expect.poll(() => (flush(), style().left), engineWait).toBe(`${window.innerWidth - 250}px`);
});

const windows = await modelGraph("formal/press-drag/FloatingWindow.tla.ts");
const inWindows = "the floating window replay";
const unit = 10;
const inUnits = (length: unknown) => Number.parseFloat(String(length)) / unit;

function resizeViewportTo(side: number): void {
  Object.assign(document.documentElement, { clientWidth: side, clientHeight: side });
}

function modelledWindow(start: string, resized: () => void) {
  const { constrained, axis } = varsOf(windows, start);
  const calls: string[] = [];
  const [enabled, setEnabled] = createSignal(true);
  const [constrainToViewport, setConstrained] = createSignal(booleanIn(constrained, inWindows));
  const windowOf = (side: number) => {
    const element = placed({ position: "fixed", width: `${side}px`, height: `${side}px` });
    return { element, excluded: childOf(element, "button") };
  };
  const shown = windowOf(unit);
  resizeViewportTo(5 * unit);
  const { ref, style, setPosition, isDragging } = mount(() =>
    createFloatingWindow({
      initialPosition: { left: 2 * unit, top: 2 * unit },
      constrainToViewport,
      constrainOffset: unit,
      excludeDragHandleSelector: "button",
      axis: axis === "x" ? "x" : undefined,
      enabled,
      onDragStart: () => calls.push("onDragStart"),
      onDragEnd: () => calls.push("onDragEnd"),
      onPositionChange: () => calls.push("onPositionChange"),
    }),
  );
  ref(shown.element);
  const show = () => {
    flush();
    Object.assign(shown.element.style, style());
  };
  show();
  const press = (target: Element = shown.element, button = 0) => {
    const { left, top } = shown.element.getBoundingClientRect();
    mouse(target, "mousedown", [left, top], button);
  };
  const arrow = (direction: string) =>
    shown.element.dispatchEvent(new KeyboardEvent("keydown", { key: `Arrow${direction}` }));
  const steps: Readonly<Record<string, (edge: GraphEdge) => void>> = {
    press: () => press(),
    pressDisabled: () => {
      setEnabled(false);
      flush();
      press();
      setEnabled(true);
    },
    pressExcluded: () => press(shown.excluded),
    pressOtherButton: () => press(shown.element, 1),
    move: ({ parameters }) => {
      const [x, y] = parameters.map(Number);
      mouse(document, "mousemove", [x * unit, y * unit]);
    },
    release: () => mouse(document, "mouseup"),
    disable: () => {
      setEnabled(false);
      flush();
      setEnabled(true);
    },
    replaceElement: () => {
      const { element } = shown;
      Object.assign(shown, windowOf(element.offsetWidth));
      element.remove();
      ref(shown.element);
    },
    resizeViewport: () => {
      const { clientWidth } = document.documentElement;
      resizeViewportTo(clientWidth === 5 * unit ? 7 * unit : 5 * unit);
      window.dispatchEvent(new Event("resize"));
    },
    arrowLeft: () => arrow("Left"),
    arrowRight: () => arrow("Right"),
    arrowUp: () => arrow("Up"),
    arrowDown: () => arrow("Down"),
    arrowDisabled: () => {
      setEnabled(false);
      flush();
      arrow("Left");
      setEnabled(true);
    },
    askLeft: () => setPosition({ left: 0 }),
    askRight: () => setPosition({ right: 0 }),
    askBottom: () => setPosition({ bottom: 0 }),
    constrain: () => setConstrained((before) => !before),
    resize: () => {
      const side = shown.element.offsetWidth === unit ? 5 * unit : unit;
      Object.assign(shown.element.style, { width: `${side}px`, height: `${side}px` });
      resized();
    },
  };
  return {
    take: async (edge: GraphEdge) => {
      const step = steps[edge.action];
      if (step === undefined) throw new Error(`the page takes no step ${edge.label}.`);
      calls.length = 0;
      step(edge);
      show();
      await Promise.resolve();
    },
    got: () => [
      calls.join(" ") || "none",
      isDragging(),
      inUnits(style().left),
      inUnits(style().top),
    ],
  };
}

function expectedIn(id: string) {
  const { called, dragging, x, y } = varsOf(windows, id);
  return [
    stringIn(called, inWindows),
    booleanIn(dragging, inWindows),
    numberIn(x, inWindows),
    numberIn(y, inWindows),
  ];
}

test("the floating window model starts with and without a constraint and an axis", () => {
  expect(windows.initial.length).toBe(4);
});

for (const start of windows.initial) {
  const setup = keyOf({ constrained: start.vars.constrained, axis: start.vars.axis });
  test(
    `every step the floating window model takes puts the window where the model says and calls what it says, with ${setup}`,
    { tags: ["rule:restated-model-press-drag-tied"] },
    async () => {
      const wrong: string[] = [];
      const observer = fakeObserver("ResizeObserver");
      const side = 5 * unit;
      const restores = ["clientWidth", "clientHeight"].map((name) =>
        replaced(document.documentElement, name, side),
      );
      try {
        const page = modelledWindow(start.id, () => observer.deliver([]));
        await takeEveryStep(windows, start, async (edge) => {
          await page.take(edge);
          const got = JSON.stringify(page.got());
          if (got !== JSON.stringify(expectedIn(edge.to))) {
            wrong.push(`from ${keyOf(varsOf(windows, edge.from))}, ${edge.label}: ${got}`);
          }
        });
      } finally {
        for (const restore of [observer.restore, ...restores]) restore();
      }
      expect(wrong).toEqual([]);
    },
  );
}
