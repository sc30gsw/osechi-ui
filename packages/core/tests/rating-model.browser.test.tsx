import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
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

const { Rating } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/rating/Rating.tla.ts");
const where = "the rating replay";
const stars = 2;

function modelledRating(start: Vars) {
  const owner = stringIn(start.owner, where);
  const calls: string[] = [];
  const [value, setValue] = createSignal(numberIn(start.value, where));
  const [disabled, setDisabled] = createSignal(booleanIn(start.isOff, where));
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Rating
        count={stars}
        allowClear={booleanIn(start.allowClear, where)}
        value={owner === "rating" ? undefined : value()}
        disabled={disabled()}
        onHover={(next) => calls.push(`hover ${next}`)}
        onChange={(next) => {
          calls.push(`change ${next}`);
          if (owner === "takingApp") setValue(next);
        }}
      />
    ),
    host,
  );
  flush();
  const root = host.firstElementChild as HTMLElement;
  const radio = (rating: number) =>
    host.querySelector(`input[value="${rating}"]`) as HTMLInputElement;
  const key = (on: Element, type: string) =>
    on.dispatchEvent(new KeyboardEvent(type, { key: "ArrowRight", bubbles: true }));
  const pointer = (type: string) => new PointerEvent(type, { pointerType: "mouse" });
  const steps: Readonly<Record<string, (to: number) => void>> = {
    point: (to) => radio(to).dispatchEvent(pointer("pointerenter")),
    leave: () => root.dispatchEvent(pointer("pointerleave")),
    arrow: (to) => {
      key(radio(0), "keydown");
      radio(to).click();
      key(radio(to), "keyup");
    },
    blur: () => radio(0).dispatchEvent(new FocusEvent("blur")),
    ask: (to) => radio(to).click(),
    switchOff: () => setDisabled((held) => !held),
    appWrites: (next) => setValue(next),
  };
  return {
    take: ({ action, parameters: [to] }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`the rating takes no step ${action}.`);
      calls.length = 0;
      step(to === undefined ? 0 : numberIn(to, where));
      flush();
      return { calls: [...calls], filled: host.querySelectorAll("svg[data-filled]").length };
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

const callOf = (name: string, told: TlaValue) => {
  if (told === "gone") return [`${name} -1`];
  return typeof told === "number" ? [`${name} ${told}`] : [];
};

for (const start of graph.initial) {
  const { owner, allowClear, isOff } = start.vars;
  test(
    `every step the rating model takes with the value held by ${stringIn(owner, where)}, allowClear ${booleanIn(allowClear, where) ? "on" : "off"}, ${booleanIn(isOff, where) ? "disabled" : "enabled"} at the start, calls and shows what the model says`,
    { tags: ["rule:restated-model-rating-tied"] },
    async () => {
      using rating = modelledRating(start.vars);
      const taken: string[] = [];
      await takeEveryStep(graph, start, async (edge) => {
        const after = varsOf(graph, edge.to);
        taken.push(edge.label);
        expect(rating.take(edge), taken.slice(-10).join(", ")).toEqual({
          calls: [...callOf("hover", after.hovered), ...callOf("change", after.changed)],
          filled: after.previewed === "none" ? after.value : after.previewed,
        });
      });
      expect(taken.length).toBeGreaterThan(0);
    },
  );
}
