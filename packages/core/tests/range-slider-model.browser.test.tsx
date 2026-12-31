import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  numberIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";

const { RangeSlider } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/range-slider/RangeSlider.tla.ts");
const where = "the range slider replay";
const greatest = 3;
const marks = [{ value: 0 }, { value: 1 }, { value: 3 }];
const keysOf: Readonly<Record<string, string>> = {
  first: "Home",
  last: "End",
  up: "ArrowUp",
  down: "ArrowDown",
};

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["cancelAnimationFrame", "clearTimeout", "requestAnimationFrame", "setTimeout"],
  });
});

afterEach(() => {
  vi.useRealTimers();
});

function modelledSlider(start: Vars) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <RangeSlider
        max={greatest}
        styles={{ trackContainer: { height: "1rem" } }}
        marks={marks}
        restrictToMarks={stringIn(start.reach, where) === "marks"}
        minRange={numberIn(start.minRange, where)}
        maxRange={numberIn(start.maxRange, where)}
        pushOnOverlap={booleanIn(start.pushOnOverlap, where)}
        defaultValue={[numberIn(start.from, where), numberIn(start.to, where)]}
      />
    ),
    host,
  );
  flush();
  const thumbs = [...host.querySelectorAll<HTMLElement>('[role="slider"]')];
  const track = host.querySelector(".osechi-RangeSlider-trackContainer");
  if (track === null) throw new Error("The track is not rendered.");
  const mouse = (on: EventTarget, type: string, to: number) => {
    const { left, width } = track.getBoundingClientRect();
    const clientX = left + (width * to) / greatest;
    on.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX }));
  };
  const steps: Readonly<Record<string, (parameters: readonly TlaValue[]) => void>> = {
    press: ([to]) => {
      mouse(track, "mousedown", numberIn(to, where));
      vi.advanceTimersToNextFrame();
    },
    pressThumb: ([end, to]) => {
      const thumb = thumbs[numberIn(end, where)];
      if (thumb === undefined) throw new Error("The thumb is not rendered.");
      mouse(thumb, "mousedown", numberIn(to, where));
      vi.advanceTimersToNextFrame();
    },
    dragTo: ([to]) => {
      mouse(document, "mousemove", numberIn(to, where));
      vi.advanceTimersToNextFrame();
    },
    key: ([end, move]) =>
      thumbs[numberIn(end, where)]?.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: keysOf[stringIn(move, where)],
          bubbles: true,
          cancelable: true,
        }),
      ),
    release: () => {
      mouse(document, "mouseup", 0);
      vi.runAllTimers();
    },
  };
  return {
    take: ({ action, parameters }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`the range slider takes no step ${action}.`);
      step(parameters);
      flush();
      return {
        values: thumbs.map((thumb) => Number(thumb.getAttribute("aria-valuenow"))),
        dragged: thumbs.map((thumb) => thumb.hasAttribute("data-dragging")),
      };
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

test(
  "every step the range slider model takes, from each of its settings, leaves the two thumbs where the model says",
  { tags: ["rule:restated-model-range-slider-tied"] },
  async () => {
    const replayed: number[] = [];
    for (const start of graph.initial) {
      using slider = modelledSlider(start.vars);
      const taken: string[] = [];
      await takeEveryStep(graph, start, async (edge) => {
        const after = varsOf(graph, edge.to);
        const isDragged = after.held !== "none";
        taken.push(edge.label);
        expect(
          slider.take(edge),
          `${JSON.stringify(start.vars)}: ${taken.slice(-10).join(", ")}`,
        ).toEqual({
          values: [after.from, after.to],
          dragged: [isDragged, isDragged],
        });
      });
      replayed.push(taken.length);
    }
    expect(replayed.every((steps) => steps > 0)).toBe(true);
  },
);
