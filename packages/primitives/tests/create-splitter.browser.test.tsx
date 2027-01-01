import * as fc from "fast-check";
import { createSignal } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, keyOf, numberIn, numbersIn } from "../../../scripts/formal/tla-value.ts";
import { createSplitter, type SplitterPaneSize, type SplitterReturn } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { nextTask, settled } from "#/tests/support/dom.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";
import { replaced } from "#/tests/support/replace.ts";
import {
  halves,
  key,
  logged,
  pointerAt,
  pressed,
  renderedSplitter,
} from "#/tests/support/splitter-panes.tsx";
import { assertProperty } from "../../../tests/support/properties.ts";

test("the arrow keys move a handle by step, and by shiftStep with Shift, and one across the axis is left to the page", () => {
  const { handle, value } = logged({ panels: halves, step: 5, shiftStep: 20 });

  expect(pressed(handle(), "ArrowRight")).toBe(true);
  expect(value()).toBe("55");
  pressed(handle(), "ArrowLeft", { shiftKey: true });
  expect(value()).toBe("35");
  expect(pressed(handle(), "ArrowDown")).toBe(false);
  expect(value()).toBe("35");
});

test("two keys before a flush add up", () => {
  const { handle, value, calls } = logged({ panels: halves });

  key(handle(), "ArrowRight");
  key(handle(), "ArrowRight");
  flush();
  expect(value()).toBe("52");
  expect(calls).toEqual([
    ["sizes", 51, 49],
    ["sizes", 52, 48],
  ]);
});

test("a handle shows its state and its limits, and a disabled one leaves the tab order and does nothing", () => {
  const [disabled, setDisabled] = createSignal(false);
  const { handle, calls } = logged(
    { panels: [{ defaultSize: 30, min: 10, max: 60 }, { defaultSize: 70 }] },
    disabled,
  );
  const shown = () =>
    Object.fromEntries(
      handle()
        .getAttributeNames()
        .filter((name) => !["style", "aria-label", "role"].includes(name))
        .map((name) => [name, handle().getAttribute(name)]),
    );
  const always = {
    "aria-orientation": "vertical",
    "aria-valuenow": "30",
    "aria-valuemin": "10",
    "aria-valuemax": "60",
    "data-orientation": "horizontal",
    "data-index": "0",
  };

  expect(shown()).toEqual({ ...always, tabindex: "0" });
  setDisabled(true);
  flush();
  expect(shown()).toEqual({
    ...always,
    tabindex: "-1",
    "aria-disabled": "true",
    "data-disabled": "",
  });
  for (const name of ["ArrowRight", "Home", "End", "Enter"]) {
    expect(pressed(handle(), name)).toBe(false);
  }
  pointerAt("pointerdown", handle(), 0);
  pointerAt("pointerup", document, 100);
  handle().dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  expect(calls).toEqual([]);
});

test("a drag resizes once a frame, tells its start when it first moves and its end, and marks the handle while it lasts", async () => {
  const { handle, value, calls } = logged({ panels: halves });

  pointerAt("pointerdown", handle(), 500);
  flush();
  expect(handle().getAttribute("data-active")).toBe("");
  pointerAt("pointermove", document, 520);
  pointerAt("pointermove", document, 540);
  expect(calls).toEqual([]);
  await settled();
  flush();
  expect(value()).toBe("54");
  pointerAt("pointermove", document, 550);
  pointerAt("pointerup", document, 600);
  flush();
  expect(calls).toEqual([
    ["start", 0],
    ["sizes", 54, 46],
    ["sizes", 60, 40],
    ["end", 0, 60, 40],
  ]);
  expect(handle().getAttribute("data-active")).toBeNull();
  pointerAt("pointermove", document, 700);
  await settled();
  expect(calls).toHaveLength(4);
});

test("a drag follows the axis and the direction", () => {
  const down = logged({ panels: halves, orientation: "vertical" });
  pointerAt("pointerdown", down.handle(), 0, { clientY: 100 });
  pointerAt("pointerup", document, 900, { clientY: 200 });
  flush();
  expect(down.value()).toBe("60");

  const mirrored = logged({ panels: halves, dir: "rtl" });
  pointerAt("pointerdown", mirrored.handle(), 100);
  pointerAt("pointerup", document, 200);
  flush();
  expect(mirrored.value()).toBe("40");

  const both = logged({ panels: halves, dir: "rtl", orientation: "vertical" });
  pointerAt("pointerdown", both.handle(), 0, { clientY: 100 });
  pointerAt("pointerup", document, 0, { clientY: 200 });
  flush();
  expect(both.value()).toBe("60");
});

test("a second button and a second pointer start no drag, and neither disturbs the one going on", () => {
  const { handle, calls } = logged({ panels: halves });

  pointerAt("pointerdown", handle(), 500, { button: 2 });
  pointerAt("pointerup", document, 600, { button: 2 });
  expect(calls).toEqual([]);
  pointerAt("pointerdown", handle(), 500);
  pointerAt("pointerdown", handle(), 900, { pointerId: 2 });
  pointerAt("pointerup", document, 900, { pointerId: 2 });
  pointerAt("pointerup", document, 510);
  expect(calls).toEqual([
    ["start", 0],
    ["sizes", 51, 49],
    ["end", 0, 51, 49],
  ]);
});

test("a handle that is disabled during a drag ends it and drops the move that waits for a frame", async () => {
  const [disabled, setDisabled] = createSignal(false);
  const { handle, value, calls } = logged({ panels: halves }, disabled);

  pointerAt("pointerdown", handle(), 500);
  pointerAt("pointermove", document, 700);
  setDisabled(true);
  flush();
  await settled();
  flush();
  expect(value()).toBe("50");
  expect(handle().getAttribute("data-active")).toBeNull();
  expect(calls).toEqual([]);
});

test("a handle that leaves the page during a drag ends it at the next event of a pointer", async () => {
  const { handle, calls, removeHandles } = logged({ panels: halves });

  pointerAt("pointerdown", handle(), 500);
  pointerAt("pointermove", document, 600);
  await settled();
  removeHandles();
  flush();
  pointerAt("pointermove", document, 700);
  pointerAt("pointerup", document, 700);
  expect(calls).toEqual([
    ["start", 0],
    ["sizes", 60, 40],
    ["end", 0, 60, 40],
  ]);
});

test("an owner disposed during a drag ends it, and a signal its onResizeEnd writes raises no diagnostic", async () => {
  const [ended, setEnded] = createSignal<readonly SplitterPaneSize[]>([]);
  const { handle, calls } = logged({
    panels: halves,
    onResizeEnd: (_index, sizes) => setEnded(sizes),
  });

  pointerAt("pointerdown", handle(), 500);
  pointerAt("pointermove", document, 600);
  await settled();
  pointerAt("pointermove", document, 700);
  unmount();
  pointerAt("pointerup", document, 700);
  await nextTask();
  flush();
  expect(calls).toEqual([
    ["start", 0],
    ["sizes", 60, 40],
  ]);
  expect(ended()).toEqual([60, 40]);
});

test("a double click gives the two panes their default ratio, unless resetOnDoubleClick is false", () => {
  const [resets, setResets] = createSignal(false);
  const { splitter, handle } = logged({
    panels: [{ defaultSize: 20 }, { defaultSize: 30 }, { defaultSize: 50 }],
    resetOnDoubleClick: resets,
  });
  const doubleClick = () => {
    handle().dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    flush();
    return splitter.sizes();
  };
  splitter.setSizes([10, 20, 70]);
  flush();

  expect(doubleClick()).toEqual([10, 20, 70]);
  setResets(true);
  flush();
  expect(doubleClick()).toEqual([12, 18, 70]);
});

test("controlled, it asks for a change and shows what sizes gives, and a refused request leaves nothing behind", () => {
  const [sizes, setSizes] = createSignal<readonly SplitterPaneSize[]>([50, 50]);
  const { handle, value, calls } = logged({ panels: halves, sizes });

  pressed(handle(), "ArrowRight");
  pressed(handle(), "ArrowRight");
  expect(value()).toBe("50");
  expect(calls).toEqual([
    ["sizes", 51, 49],
    ["sizes", 51, 49],
  ]);
  setSizes([30, 70]);
  flush();
  expect(value()).toBe("30");
});

test("a request that changes nothing calls nothing", () => {
  const { splitter, handle, calls } = logged({ panels: [{ defaultSize: 50, max: 50 }, halves[1]] });

  splitter.setSizes([50, 50]);
  splitter.collapse(0);
  splitter.expand(0);
  splitter.reset(0);
  splitter.reset(7);
  expect(pressed(handle(), "ArrowRight")).toBe(true);
  expect(calls).toEqual([]);
});

type Model = Tick<number> & { before: number; calls: number[] };
type Real = { splitter: SplitterReturn<HTMLElement>; handle: HTMLElement; calls: number[] };

const [least, neighbourLeast, first] = [10, 20, 40];

const within = (size: number) => Math.min(Math.max(size, least), 100 - neighbourLeast);

function asked(model: Model, next: number): void {
  if (next === model.staged) return;
  if (next === 0) model.before = model.staged;
  model.staged = next;
  model.calls.push(next);
}

const movedBy = (staged: number, delta: number) =>
  staged + delta < least && delta < 0 ? 0 : within(staged + delta);

function step(
  label: string,
  next: (staged: number, model: Model) => number,
  run: (real: Real) => void,
) {
  return fc.constant(
    command<Model, Real>(label, (model, real) => {
      asked(model, next(model.staged, model));
      run(real);
      expect(real.calls, "the sizes onSizeChange is called with").toEqual(model.calls);
    }),
  );
}

const opened = (staged: number, { before }: Model) =>
  staged === 0 ? Math.min(before, 100 - neighbourLeast) : staged;

const commands = [
  ...(
    [
      ["ArrowRight", false, 1],
      ["ArrowLeft", false, -1],
      ["ArrowRight", true, 25],
      ["ArrowLeft", true, -25],
    ] as const
  ).map(([name, shiftKey, delta]) =>
    step(
      `${shiftKey ? "Shift+" : ""}${name}`,
      (staged) => movedBy(staged, delta),
      ({ handle }) => key(handle, name, { shiftKey }),
    ),
  ),
  step(
    "End",
    () => 100 - neighbourLeast,
    ({ handle }) => key(handle, "End"),
  ),
  step(
    "Enter",
    (staged, model) => (staged === 0 ? opened(staged, model) : 0),
    ({ handle }) => key(handle, "Enter"),
  ),
  step(
    "collapse",
    () => 0,
    ({ splitter }) => splitter.collapse(0),
  ),
  step("expand", opened, ({ splitter }) => splitter.expand(0)),
  step(
    "reset",
    () => first,
    ({ splitter }) => splitter.reset(0),
  ),
  fc.integer({ min: least, max: 100 - neighbourLeast }).map((size) =>
    command<Model, Real>(`setSizes ${size}`, (model, real) => {
      asked(model, size);
      real.splitter.setSizes([size, 100 - size]);
    }),
  ),
  fc.constant(
    flushCommand<Model, Real>((model, { splitter }) => {
      expect(splitter.sizes()).toEqual([model.committed, 100 - model.committed]);
      expect(splitter.collapsed()).toEqual([model.committed === 0, false]);
    }),
  ),
];

test("for every generated sequence of keys, commands and flushes, two panes agree with a model of the first one's size", async (context) => {
  await assertProperty(
    context,
    fc.property(fc.commands(commands, { maxCommands: 30, size: "medium" }), (sequence) => {
      const calls: number[] = [];
      const { splitter, handle } = renderedSplitter({
        panels: [
          { defaultSize: first, min: least, collapsible: true },
          { defaultSize: 100 - first, min: neighbourLeast },
        ],
        shiftStep: 25,
        onSizeChange: ([size]) => calls.push(Number(size)),
      });
      const model: Model = { staged: first, committed: first, before: first, calls: [] };
      fc.modelRun(() => ({ model, real: { splitter, handle: handle(), calls } }), sequence);
      unmount();
    }),
  );
});

const dragModel = await modelGraph("formal/splitter/SplitterDrag.tla.ts");
const inDrag = "the splitter drag replay";
const placeSize = 10;

function heldFrames(): { pending: () => boolean; run: () => void } {
  const frames: { waiting?: FrameRequestCallback } = {};
  onTestFinished(
    replaced(window, "requestAnimationFrame", (callback: FrameRequestCallback) => {
      frames.waiting = callback;
      return 1;
    }),
  );
  onTestFinished(replaced(window, "cancelAnimationFrame", () => (frames.waiting = undefined)));
  return {
    pending: () => frames.waiting !== undefined,
    run: () => {
      const { waiting } = frames;
      frames.waiting = undefined;
      waiting?.(0);
    },
  };
}

function modelledDrag(frames: ReturnType<typeof heldFrames>) {
  const [disabled, setDisabled] = createSignal(false);
  const calls: string[] = [];
  const { splitter, handle } = renderedSplitter(
    {
      panels: halves,
      onResizeStart: () => calls.push("start"),
      onResizeEnd: () => calls.push("end"),
    },
    disabled,
  );
  return {
    take: ({ action, parameters, to }: GraphEdge) => {
      calls.length = 0;
      if (action === "frame") frames.run();
      else if (action === "letGo") {
        setDisabled(true);
        flush();
        setDisabled(false);
      } else {
        const pointerId = numberIn(parameters[0], inDrag);
        const place = numbersIn(varsOf(dragModel, to).at, inDrag)[pointerId - 1];
        const type = { press: "down", move: "move", release: "up", cancel: "cancel" }[action];
        if (type === undefined) throw new Error(`the page takes no step ${action}.`);
        const position = place * placeSize * 10;
        pointerAt(`pointer${type}`, action === "press" ? handle() : document, position, {
          pointerId,
        });
      }
      flush();
    },
    got: () => ({
      calls: [...calls],
      isActive: splitter.activeHandle() === 0,
      waits: frames.pending(),
      size: Number(splitter.sizes()[0]),
    }),
  };
}

function expectedAlong(edges: readonly GraphEdge[]) {
  const drag = { from: 50, size: 50 };
  let expected: unknown;
  for (const edge of edges) {
    const from = varsOf(dragModel, edge.from);
    const to = varsOf(dragModel, edge.to);
    const [starts, ends] = [booleanIn(to.starts, inDrag), booleanIn(to.ends, inDrag)];
    const isFrame = edge.action === "frame";
    if (isFrame ? booleanIn(to.resizing, inDrag) : ends && edge.action === "release") {
      const moved = numberIn(to.shown, inDrag) - numberIn(from.from, inDrag);
      drag.size = drag.from + moved * placeSize;
    }
    const holder = numberIn(to.holder, inDrag);
    if (edge.action === "press" && edge.parameters[0] === holder) drag.from = drag.size;
    expected = {
      calls: [...(starts ? ["start"] : []), ...(ends ? ["end"] : [])],
      isActive: holder !== 0,
      waits: booleanIn(to.waits, inDrag),
      size: drag.size,
    };
  }
  return expected;
}

test(
  "every step the splitter drag model takes, from every state, gives the callbacks, the active handle, the waiting frame and the size the model says",
  { tags: ["rule:restated-model-splitter-tied"] },
  () => {
    const [start] = dragModel.initial;
    const frames = heldFrames();
    const wrong: string[] = [];
    const steps = reachedFrom(dragModel, start.id).flatMap((from) => dragModel.out.get(from) ?? []);
    expect(steps).not.toEqual([]);
    for (const edge of steps) {
      const path = [...pathBetween(dragModel, start.id, edge.from), edge];
      const page = modelledDrag(frames);
      for (const taken of path) page.take(taken);
      const [got, expected] = [page.got(), expectedAlong(path)].map((side) => JSON.stringify(side));
      if (got !== expected) {
        wrong.push(
          `${edge.label} from ${keyOf(varsOf(dragModel, edge.from))}: ${got}, not ${expected}`,
        );
      }
      unmount();
      frames.run();
    }
    expect(wrong).toEqual([]);
  },
);

test("callbacks that read signals and a redistribute behind a getter are read at each resize", () => {
  const [redistribute, setRedistribute] = createSignal<"nearest" | undefined>(undefined);
  const resizing = vi.fn<(sizes: readonly SplitterPaneSize[]) => void>();
  const splitter = mount(() =>
    createSplitter({
      panels: [{ defaultSize: 40 }, { defaultSize: 20, min: 20 }, { defaultSize: 40 }],
      onSizeChange: resizing,
      get redistribute() {
        return redistribute();
      },
    }),
  );
  splitter.ref(document.createElement("div"));
  const handle = document.createElement("div");
  handle.addEventListener("keydown", (event) =>
    splitter.getHandleProps({ index: 0 }).onKeyDown(event),
  );

  key(handle, "ArrowRight");
  expect(resizing).not.toHaveBeenCalled();
  setRedistribute("nearest");
  flush();
  key(handle, "ArrowRight");
  expect(resizing).toHaveBeenCalledWith([41, 20, 39]);
});
