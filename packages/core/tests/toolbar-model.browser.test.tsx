import { render } from "@solidjs/web";
import { createSignal, flush, For } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import {
  booleanIn,
  keyOf,
  numberIn,
  stringIn,
  stringsIn,
  type TlaValue,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { modelGraph } from "../../primitives/tests/support/model-graph.ts";
import type * as Library from "#/src/index.ts";

const { Toolbar } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/toolbar/Toolbar.tla.ts");
const where = "the toolbar replay";
const none = 0;
const every = [1, 2, 3];

const nextTask = () =>
  new Promise<void>((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      done();
    };
    port2.postMessage(undefined);
  });

const settled = async () => {
  flush();
  await nextTask();
  flush();
};

function modelledToolbar() {
  const [loop, setLoop] = createSignal(true);
  const [conditions, setConditions] = createSignal(every.map(() => "enabled"));
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Toolbar aria-label="Numbers" loop={loop()}>
        <For each={every.filter((toggle) => conditions()[toggle - 1] !== "gone")}>
          {(toggle) => (
            <Toolbar.Toggle disabled={conditions()[toggle - 1] === "disabled"}>
              {toggle}
            </Toolbar.Toggle>
          )}
        </For>
      </Toolbar>
    ),
    host,
  );
  const shown = () => [...host.querySelectorAll<HTMLElement>("[data-toolbar-toggle]")];
  const numberOf = (toggle: HTMLElement) => Number(toggle.textContent);
  const focused = () => shown().find((toggle) => toggle === document.activeElement);
  const focusOn = (number: number) =>
    shown()
      .find((toggle) => numberOf(toggle) === number)
      ?.focus();
  const acts: Readonly<Record<string, (...values: TlaValue[]) => void>> = {
    press: (key) =>
      focused()?.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: stringIn(key, where),
          bubbles: true,
          cancelable: true,
        }),
      ),
    focusOn: (toggle) => focusOn(Number(toggle)),
    leave: () => focused()?.blur(),
    change: (toggle, to) =>
      setConditions((from) =>
        from.map((each, at) => (at + 1 === Number(toggle) ? stringIn(to, where) : each)),
      ),
    turnLoop: () => setLoop((on) => !on),
  };
  return {
    startAt: async (vars: Vars) => {
      setLoop(booleanIn(vars.loop, where));
      setConditions(every.map(() => "enabled"));
      await settled();
      focusOn(numberIn(vars.held, where));
      if (numberIn(vars.focus, where) === none) focused()?.blur();
      setConditions(stringsIn(vars.toggles, where));
      await settled();
    },
    take: async ({ action, parameters }: GraphEdge) => {
      acts[action](...parameters);
      await settled();
    },
    got: () => {
      const toggle = focused();
      return {
        conditions: shown().map((each) => [numberOf(each), each.hasAttribute("disabled")]),
        focus: toggle === undefined ? none : numberOf(toggle),
        tabStops: shown()
          .filter((each) => each.tabIndex === 0)
          .map(numberOf),
      };
    },
    leave: () => {
      dispose();
      host.remove();
    },
  };
}

function expectedOf({ toggles, focus, tabStop }: Vars) {
  const stop = numberIn(tabStop, where);
  return {
    conditions: stringsIn(toggles, where).flatMap((condition, at) =>
      condition === "gone" ? [] : [[at + 1, condition === "disabled"]],
    ),
    focus: numberIn(focus, where),
    tabStops: stop === none ? [] : [stop],
  };
}

test(
  "a toolbar takes every step of its model: its toggles, the one with focus and its one tab stop are the model's",
  { timeout: 60_000 },
  async () => {
    const wrong: string[] = [];
    let taken = 0;
    let toolbar = modelledToolbar();
    onTestFinished(() => toolbar.leave());
    for (const { id, vars } of graph.states.values()) {
      for (const edge of graph.out.get(id) ?? []) {
        const to = graph.states.get(edge.to)?.vars;
        if (to === undefined) throw new Error(`the model's graph has no state ${edge.to}.`);
        if (numberIn(vars.held, where) === none) {
          toolbar.leave();
          toolbar = modelledToolbar();
        }
        await toolbar.startAt(vars);
        await toolbar.take(edge);
        taken += 1;
        const [got, expected] = [toolbar.got(), expectedOf(to)].map(keyOf);
        if (got !== expected) wrong.push(`${keyOf(vars)}, ${edge.label}: ${got}, not ${expected}`);
      }
    }
    expect(taken).toBe(2052);
    expect(wrong.slice(0, 5)).toEqual([]);
  },
);
