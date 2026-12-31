import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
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

const { Slider } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/slider/Slider.tla.ts");
const where = "the slider replay";
const greatest = 2;

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["cancelAnimationFrame", "clearTimeout", "requestAnimationFrame", "setTimeout"],
  });
});

afterEach(() => {
  vi.useRealTimers();
});

function modelledSlider(start: Vars) {
  const owner = stringIn(start.owner, where);
  const calls: string[] = [];
  const [value, setValue] = createSignal(numberIn(start.value, where));
  const [disabled, setDisabled] = createSignal(booleanIn(start.isOff, where));
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Slider
        max={greatest}
        largeStep={0}
        value={owner === "slider" ? undefined : value()}
        disabled={disabled()}
        onChange={(next) => {
          calls.push(`change ${next}`);
          if (owner === "takingApp") setValue(next);
        }}
        onChangeEnd={(next) => calls.push(`end ${next}`)}
      />
    ),
    host,
  );
  flush();
  const found = (selector: string) => {
    const element = host.querySelector<HTMLElement>(selector);
    if (element === null) throw new Error(`${selector} is not rendered.`);
    return element;
  };
  const track = found(".osechi-Slider-trackContainer");
  const thumb = found('[role="slider"]');
  const shown = () => Number(thumb.getAttribute("aria-valuenow"));
  const mouse = (on: EventTarget, type: string, clientX = 0) =>
    on.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX }));
  const keyTo = (to: number) => {
    if (to === shown()) return "PageUp";
    if (to === 0) return "Home";
    if (to === greatest) return "End";
    return to > shown() ? "ArrowRight" : "ArrowLeft";
  };
  const steps: Readonly<Record<string, (to: number) => void>> = {
    press: () => {
      host.hidden = true;
      mouse(track, "mousedown");
      vi.advanceTimersToNextFrame();
      host.hidden = false;
    },
    dragTo: (to) => {
      const { left, width } = track.getBoundingClientRect();
      mouse(document, "mousemove", left + (width * to) / greatest);
      vi.advanceTimersToNextFrame();
    },
    key: (to) =>
      thumb.dispatchEvent(
        new KeyboardEvent("keydown", { key: keyTo(to), bubbles: true, cancelable: true }),
      ),
    release: () => {
      mouse(document, "mouseup");
      vi.runAllTimers();
    },
    switchOff: () => setDisabled((held) => !held),
    appWrites: (next) => setValue(next),
  };
  return {
    take: ({ action, parameters: [to] }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`the slider takes no step ${action}.`);
      calls.length = 0;
      step(to === undefined ? 0 : numberIn(to, where));
      flush();
      return { calls: [...calls], value: shown(), dragged: thumb.hasAttribute("data-dragging") };
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

const callOf = (name: string, told: TlaValue) =>
  typeof told === "number" ? [`${name} ${told}`] : [];

for (const start of graph.initial) {
  const { owner, isOff } = start.vars;
  test(
    `every step the slider model takes with the value held by ${stringIn(owner, where)}, ${booleanIn(isOff, where) ? "disabled" : "enabled"} at the start, calls and shows what the model says`,
    { tags: ["rule:restated-model-slider-tied"] },
    async () => {
      using slider = modelledSlider(start.vars);
      const taken: string[] = [];
      await takeEveryStep(graph, start, async (edge) => {
        const after = varsOf(graph, edge.to);
        taken.push(edge.label);
        expect(slider.take(edge), taken.slice(-10).join(", ")).toEqual({
          calls: [...callOf("change", after.changed), ...callOf("end", after.ended)],
          value: after.value,
          dragged: after.drag !== "resting",
        });
      });
      expect(taken.length).toBeGreaterThan(0);
    },
  );
}
