import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, keyOf, numberIn, stringIn } from "../../../scripts/formal/tla-value.ts";
import { childOf, mouse, placed } from "#/spec/gestures.ts";
import { createFloatingWindow } from "#/src/index.ts";
import { flush, mount, unmount, watch } from "#/tests/support/browser-harness.ts";
import { box, engineWait } from "#/tests/support/dom.ts";
import { fakeObserver } from "#/tests/support/fake-observer.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";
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

const windows = await modelGraph(formalModels.floatingWindow);
const inWindows = "the floating window replay";
const unit = 100;
const inUnits = (length: unknown) => Number.parseFloat(String(length)) / unit;

function resizeViewportTo(side: number): void {
  Object.assign(window, { innerWidth: side, innerHeight: side });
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
  const steps: Readonly<Record<string, (label: string) => void>> = {
    press: () => press(),
    pressDisabled: () => {
      setEnabled(false);
      flush();
      press();
      setEnabled(true);
    },
    pressExcluded: () => press(shown.excluded),
    pressOtherButton: () => press(shown.element, 1),
    move: (label) => {
      const [, x, y] = label.split("_").map(Number);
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
    resizeViewport: () => resizeViewportTo(window.innerWidth === 5 * unit ? 7 * unit : 5 * unit),
    askLeft: () => setPosition({ left: 0 }),
    askRight: () => setPosition({ right: 0 }),
    askBottom: () => setPosition({ bottom: 0 }),
    constrain: () => setConstrained((before) => !before),
    resize: () => {
      const side = shown.element.offsetWidth === unit ? 3 * unit : unit;
      Object.assign(shown.element.style, { width: `${side}px`, height: `${side}px` });
      resized();
    },
  };
  return {
    take: async ({ label }: GraphEdge) => {
      const step = steps[label.split("_")[0]];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      calls.length = 0;
      step(label);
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
      const restores = ["innerWidth", "innerHeight"].map((name) => replaced(window, name, side));
      try {
        for (const from of reachedFrom(windows, start.id)) {
          const path = pathBetween(windows, start.id, from);
          for (const edge of windows.out.get(from) ?? []) {
            const page = modelledWindow(start.id, () => observer.deliver([]));
            for (const step of [...path, edge]) await page.take(step);
            const got = JSON.stringify(page.got());
            if (got !== JSON.stringify(expectedIn(edge.to))) {
              wrong.push(`from ${keyOf(varsOf(windows, from))}, ${edge.label}: ${got}`);
            }
            unmount();
            document.body.replaceChildren();
          }
        }
      } finally {
        for (const restore of [observer.restore, ...restores]) restore();
      }
      expect(wrong).toEqual([]);
    },
  );
}
