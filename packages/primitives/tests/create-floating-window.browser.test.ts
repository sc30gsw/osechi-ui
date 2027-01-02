import { createEffect, createSignal } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, keyOf, numberIn, stringIn } from "../../../scripts/formal/tla-value.ts";
import { branch } from "#/spec/branch.ts";
import { childOf, mouse, placed, touch } from "#/spec/gestures.ts";
import {
  createFloatingWindow,
  type FloatingWindowOptions,
  type FloatingWindowPosition,
} from "#/src/index.ts";
import { flush, mount, record, unmount, watch } from "#/tests/support/browser-harness.ts";
import { attached, box, engineWait, nextTask, settled } from "#/tests/support/dom.ts";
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

test("without options nothing is reported as the window is made and placed", () => {
  const reported = vi.spyOn(console, "error").mockImplementation(() => undefined);
  try {
    mount(() => createFloatingWindow()).ref(placed({ position: "fixed" }));
    flush();
    expect(reported).not.toHaveBeenCalled();
  } finally {
    reported.mockRestore();
  }
});

const [placedWidth, placedHeight] = [100, 50];

const placesOfTheStyles: readonly [string, Readonly<Record<string, string>>, () => number[]][] = [
  ["the corner of the viewport", { position: "fixed", left: "0", top: "0" }, () => [0, 0]],
  [
    "left and top, whatever the margins",
    { position: "fixed", left: "20px", top: "30px", margin: "10px" },
    () => [20, 30],
  ],
  [
    "right and bottom alone",
    { position: "static", right: "20px", bottom: "30px" },
    () => [
      document.documentElement.clientWidth - placedWidth - 20,
      document.documentElement.clientHeight - placedHeight - 30,
    ],
  ],
  [
    "the far corner for an element with no edges",
    { position: "static" },
    () => [
      document.documentElement.clientWidth - placedWidth,
      document.documentElement.clientHeight - placedHeight,
    ],
  ],
];

for (const [what, styles, expected] of placesOfTheStyles) {
  test(`with no initial position the window starts where its styles put it: ${what}`, () => {
    const { ref, style } = mount(() => createFloatingWindow());
    ref(placed(styles));
    flush();

    const [left, top] = expected();
    expect(style()).toMatchObject({ left: `${left}px`, top: `${top}px` });
  });
}

function windowInPlaceOfAnother(options: FloatingWindowOptions = {}) {
  const told: FloatingWindowPosition[] = [];
  const floating = mount(() =>
    createFloatingWindow({ ...options, onPositionChange: (position) => told.push(position) }),
  );
  floating.ref(placed({ position: "fixed", left: "20px", top: "30px" }));
  flush();
  const next = placed({ position: "fixed", left: "70px", top: "80px" });
  const release = branch(() => floating.ref(next));
  flush();
  return { ...floating, next, release, told };
}

test("a window that leaves in the update that put it in the place of another is not placed, with no error", async () => {
  const errors = record(window, "error");
  const { told } = windowInPlaceOfAnother();
  const before = told.length;

  unmount();
  await nextTask();
  expect(told).toHaveLength(before);
  expect(errors).toEqual([]);
});

for (const [initialPosition, left, top] of [
  [{ left: 5 }, "5px", "40px"],
  [{ top: 5 }, "35px", "5px"],
] as const) {
  test(`with only ${Object.keys(initialPosition)[0]} given, a window in the place of another reads its other edge once its own styles are there`, async () => {
    const { next, style } = windowInPlaceOfAnother({ initialPosition });
    Object.assign(next.style, { left: "35px", top: "40px" });

    await nextTask();
    flush();
    expect(style()).toMatchObject({ left, top });
  });
}

test("positions set before the ref has an element wait for its first place, then move it one after the other", () => {
  const told: FloatingWindowPosition[] = [];
  const { ref, setPosition, style } = mount(() =>
    createFloatingWindow({
      initialPosition: { left: 20, top: 30 },
      onPositionChange: (position) => told.push(position),
    }),
  );
  setPosition({ left: 99, top: 6 });
  setPosition({ left: 5 });
  flush();
  ref(placed({ position: "fixed" }));
  flush();

  expect(style()).toMatchObject({ left: "5px", top: "6px" });
  expect(told).toEqual([
    { x: 20, y: 30 },
    { x: 99, y: 6 },
    { x: 5, y: 6 },
  ]);
});

test("a position set before the window is placed holds when its ref gets the same element again", () => {
  const element = placed({ position: "fixed" });
  const { ref, setPosition, style } = mount(() => createFloatingWindow());
  ref(element);
  setPosition({ left: 5, top: 6 });
  ref(element);
  flush();

  expect(style()).toMatchObject({ left: "5px", top: "6px" });
});

test("a position set for an element that another replaces before it has a place is not kept for that one", () => {
  const { ref, setPosition, style } = mount(() =>
    createFloatingWindow({ initialPosition: { left: 20, top: 30 } }),
  );
  ref(placed({ position: "fixed" }));
  flush();
  ref(placed({ position: "fixed" }));
  setPosition({ left: 99 });
  ref(placed({ position: "fixed" }));
  flush();

  expect(style().left).toBe("20px");
});

test("a position set after a window was let go does not move it when it comes back", () => {
  const element = placed({ position: "fixed", left: "20px", top: "30px" });
  const { ref, setPosition, style } = mount(() => createFloatingWindow());
  const release = branch(() => ref(element));
  flush();
  release();
  flush();
  setPosition({ left: 99 });
  ref(element);
  flush();

  expect(style().left).toBe("20px");
});

test("a position set after a window not yet placed was let go does not move it when it comes back", async () => {
  const { ref, setPosition, style, next, release } = windowInPlaceOfAnother();
  release();
  flush();
  setPosition({ left: 99 });
  ref(next);
  flush();
  await nextTask();
  flush();

  expect(style().left).toBe("70px");
});

test("a move whose own style takes the window away is not told, with no error", () => {
  const element = placed({ position: "fixed", left: "20px", top: "30px" });
  const errors = record(window, "error");
  const told: number[] = [];
  const { ref } = mount(() => {
    const floating = createFloatingWindow({ onPositionChange: ({ x }) => told.push(x) });
    createEffect(
      () => floating.style().left,
      (left) => {
        if (left === "60px") release();
      },
    );
    return floating;
  });
  const release = branch(() => ref(element));
  flush();

  mouse(element, "mousedown", [25, 35]);
  mouse(document, "mousemove", [65, 35]);
  flush();
  expect(told).toEqual([20]);
  expect(errors).toEqual([]);
});

test("an effect on style runs again for a move, and not for a press alone", () => {
  const element = placed({ position: "fixed", left: "20px", top: "30px" });
  const { floating, seen } = mount(() => {
    const floating = createFloatingWindow();
    return { floating, seen: watch(() => floating.style().left && floating.style()) };
  });
  floating.ref(element);
  flush();
  const before = seen.length;

  mouse(element, "mousedown", [25, 35]);
  flush();
  expect(floating.isDragging()).toBe(true);
  expect(seen).toHaveLength(before);
});

for (const type of ["touchend", "touchcancel"]) {
  test(`a drag ends at a ${type} that reaches the page past the element touched`, () => {
    const element = placed({ position: "fixed" });
    const { ref, isDragging } = mount(() => createFloatingWindow());
    ref(element);
    flush();
    touch(element, "touchstart");
    flush();
    expect(isDragging()).toBe(true);

    touch(document.body, type);
    flush();
    expect(isDragging()).toBe(false);
  });
}

test("a constrained window in a frame stays inside the frame as it gets lower", async () => {
  const frame = document.createElement("iframe");
  frame.srcdoc = "<!doctype html><title>Frame</title>";
  Object.assign(frame.style, { width: "300px", height: "300px" });
  const loaded = new Promise((resolve) => frame.addEventListener("load", resolve));
  attached(frame);
  await loaded;
  const page = frame.contentDocument;
  if (!page) throw new Error("the frame has no page");
  const element = placed({ position: "fixed" });
  page.body.append(element);
  const { ref, style } = mount(() =>
    createFloatingWindow({ initialPosition: { left: 0, top: 250 }, constrainToViewport: true }),
  );
  ref(element);
  flush();
  await settled();
  await settled();
  expect(style().top).toBe("250px");

  frame.style.height = "200px";
  await expect.poll(() => (flush(), style().top), engineWait).toBe("150px");
});

test("a constrained window stays beside a scrollbar that takes room from the page", async () => {
  const root = document.documentElement;
  const left = root.clientWidth - 100;
  const { ref, style } = mount(() =>
    createFloatingWindow({ initialPosition: { left, top: 0 }, constrainToViewport: true }),
  );
  ref(placed({ position: "fixed" }));
  flush();
  await settled();
  await settled();

  onTestFinished(replaced(root, "clientWidth", left + 85));
  onTestFinished(() => void root.style.removeProperty("width"));
  root.style.width = `${left + 85}px`;
  await expect.poll(() => (flush(), style().left), engineWait).toBe(`${left - 15}px`);
});

test("a constrained window that grows once the page has settled stays inside the viewport", async () => {
  const element = placed({ position: "fixed" });
  const left = window.innerWidth - 100;
  const { ref, style } = mount(() =>
    createFloatingWindow({ initialPosition: { left, top: 0 }, constrainToViewport: true }),
  );
  ref(element);
  flush();
  await settled();
  await settled();

  element.style.width = "250px";
  await expect.poll(() => (flush(), style().left), engineWait).toBe(`${window.innerWidth - 250}px`);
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
