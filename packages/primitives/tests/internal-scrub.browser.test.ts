import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { keyOf, stringIn } from "../../../scripts/formal/tla-value.ts";
import { createMove, createRadialMove } from "#/src/index.ts";
import { pointAt } from "#/src/internal-scrub.ts";
import { branch } from "#/spec/branch.ts";
import { inArea, mouse, placedArea, touch } from "#/spec/pointer.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";
import { replaced } from "#/tests/support/replace.ts";

const scrub = await modelGraph("formal/scrub/Scrub.tla.ts");
const where = "the scrub replay";
const at = inArea(0.5, 0.5);
const held = { changed: [at] };

type Later = Map<number, () => void>;

const frames: Later = new Map();
const tasks: Later = new Map();
const restores: (() => void)[] = [];

function kept(later: Later) {
  const issued = { last: 0 };
  return (callback: () => void) => {
    issued.last += 1;
    later.set(issued.last, callback);
    return issued.last;
  };
}

function runAll(later: Later): void {
  const callbacks = [...later.values()];
  later.clear();
  for (const callback of callbacks) callback();
}

beforeEach(() => {
  frames.clear();
  tasks.clear();
  restores.push(
    replaced(window, "requestAnimationFrame", kept(frames)),
    replaced(window, "cancelAnimationFrame", (id: number) => frames.delete(id)),
    replaced(window, "setTimeout", kept(tasks) as unknown as Window["setTimeout"]),
    replaced(window, "clearTimeout", (id: number) => tasks.delete(id)),
  );
});

afterEach(() => {
  for (const restore of restores.splice(0).reverse()) restore();
});

const phases: Readonly<Record<string, string>> = {
  off: "resting",
  on: "dragging",
  "on, frame": "waiting",
  "off, task": "ending",
};

const pointers = {
  mouse: {
    press: (element: Element) => mouse(element, "mousedown", at),
    move: () => mouse(document, "mousemove", at),
    release: () => mouse(document, "mouseup", at),
  },
  touch: {
    press: (element: Element) => touch(element, "touchstart", held),
    move: () => touch(document, "touchmove", held),
    release: () => touch(document, "touchend", held),
  },
} as const;

function phaseOf(isActive: boolean, frameWaits: boolean, taskWaits: boolean): string {
  const shown = `${isActive ? "on" : "off"}${frameWaits ? ", frame" : ""}${taskWaits ? ", task" : ""}`;
  return phases[shown] ?? shown;
}

function following(hook: string, pointer: (typeof pointers)[keyof typeof pointers]) {
  const calls: string[] = [];
  const element = placedArea();
  const said = (name: string) => () => {
    calls.push(name);
  };
  const { ref, active } = mount(() =>
    hook === "move"
      ? createMove<HTMLElement>(said("change"), {
          onScrubStart: said("start"),
          onScrubEnd: said("end"),
        })
      : createRadialMove<HTMLElement>(said("change"), {
          onScrubStart: said("start"),
          onScrubEnd: said("end"),
          onChangeEnd: said("changeEnd"),
        }),
  );
  const shows = () => branch(() => ref(element));
  const page = { leave: shows() };
  flush();
  const steps: Readonly<Record<string, () => void>> = {
    press: () => pointer.press(element),
    move: pointer.move,
    frame: () => runAll(frames),
    release: pointer.release,
    cancel: () => touch(document, "touchcancel", { changed: [] }),
    settle: () => runAll(tasks),
    elementGone: () => {
      page.leave();
      flush();
      page.leave = shows();
    },
    dispose: unmount,
  };
  return {
    take: ({ label }: GraphEdge) => {
      const step = steps[label];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      calls.length = 0;
      step();
      flush();
    },
    got: () => ({
      phase: phaseOf(active(), frames.size > 0, tasks.size > 0),
      calls: [...calls],
    }),
  };
}

function modelled(id: string) {
  const { phase, calls } = varsOf(scrub, id);
  return { phase: stringIn(phase, where), calls };
}

for (const start of scrub.initial) {
  const hook = stringIn(start.vars.hook, where);
  for (const [name, pointer] of Object.entries(pointers)) {
    test(
      `every step the scrub model takes for ${hook}, by ${name}, calls what the model says, in its order, and leaves waiting what it holds`,
      { tags: ["rule:restated-model-scrub-tied"] },
      () => {
        const steps = [...reachedFrom(scrub, start.id)].flatMap((from) =>
          (scrub.out.get(from) ?? []).map((edge) => ({ from, edge })),
        );
        expect(steps).not.toEqual([]);
        const wrong: string[] = [];
        for (const { from, edge } of steps) {
          const page = following(hook, pointer);
          for (const step of [...pathBetween(scrub, start.id, from), edge]) page.take(step);
          const got = JSON.stringify(page.got());
          if (got !== JSON.stringify(modelled(edge.to))) {
            wrong.push(`from ${keyOf(varsOf(scrub, from))}, ${edge.label}: ${got}`);
          }
          unmount();
          document.body.replaceChildren();
        }
        expect(wrong).toEqual([]);
      },
    );
  }
}

test("a callback that disposes the owner stops the callbacks after it, and leaves no frame", () => {
  const calls: string[] = [];
  const element = placedArea();
  const { ref } = mount(() =>
    createRadialMove<HTMLElement>(() => calls.push("change"), { onScrubStart: unmount }),
  );
  ref(element);
  flush();
  mouse(element, "mousedown", at);

  expect([calls, frames.size, tasks.size]).toEqual([[], 0, 0]);
});

test("a callback that disposes the owner as its element goes stops the callbacks after it", () => {
  const calls: string[] = [];
  const element = placedArea();
  const { ref } = mount(() =>
    createRadialMove<HTMLElement>(() => undefined, {
      onChangeEnd: unmount,
      onScrubEnd: () => calls.push("end"),
    }),
  );
  const leave = branch(() => ref(element));
  flush();
  mouse(element, "mousedown", at);
  leave();
  flush();

  expect(calls).toEqual([]);
});

test("a touch that drags holds back the page's scroll", () => {
  const element = placedArea();
  mount(() => createMove<HTMLElement>(() => undefined)).ref(element);
  flush();
  const holdsBack = () => touch(document, "touchmove", held).defaultPrevented;

  expect(holdsBack()).toBe(false);
  pointers.touch.press(element);
  expect(holdsBack()).toBe(true);
  pointers.touch.release();
  expect(holdsBack()).toBe(false);
});

test("pointAt gives where a mouse event or a touch is", () => {
  expect(pointAt(new MouseEvent("mousemove", { clientX: 3, clientY: 4 }))).toEqual({ x: 3, y: 4 });
  expect(pointAt(undefined)).toBeUndefined();
});
