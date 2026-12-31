import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  modelGraph,
  pathBetween,
  reachedFrom,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import type { FormalModel } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { recordIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";

const { Radio } = (await import("#/dist/index.js")) as typeof Library;

const settled = () => new Promise((resolve) => setTimeout(resolve));

const cardNames = ["a", "b", "c"] as const;

type App = {
  readonly steps: Readonly<Record<string, (name: string) => unknown>>;
  readonly shown: () => unknown;
  readonly leave: () => void;
};

function placed(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  flush();
  return {
    host,
    leave: () => {
      dispose();
      host.remove();
    },
  };
}

const heldIn = (value: string) => (value === "unset" ? undefined : value === "none" ? null : value);

function groupIn(vars: Vars): App {
  const model = "formal/radio-group/RadioGroup.tla.ts";
  const [value, setValue] = createSignal(heldIn(stringIn(vars.app, model)));
  const [rule, setRule] = createSignal(stringIn(vars.rule, model));
  let takes = false;
  const { host, leave } = placed(() => (
    <Radio.Group
      value={value()}
      defaultValue={heldIn(stringIn(vars.own, model))}
      onChange={(next) => {
        if (takes) setValue(next);
      }}
      disabled={rule() === "disabled"}
      readOnly={rule() === "readOnly"}
    >
      <Radio value="a" aria-label="a" />
      <Radio value="b" aria-label="b" />
      <Radio.Card value="c">c</Radio.Card>
    </Radio.Group>
  ));
  const radios = [...host.querySelectorAll<HTMLInputElement>("input")];
  const card = host.querySelector("button") as HTMLButtonElement;
  const press = (item: string, taken: boolean) => {
    takes = taken;
    (radios.find((radio) => radio.value === item) ?? card).click();
  };
  return {
    leave,
    steps: {
      write: (next) => setValue(heldIn(next)),
      follow: (next) => setRule(next),
      press: (item) => press(item, false),
      take: (item) => press(item, true),
      refuse: (item) => press(item, false),
      look: settled,
    },
    shown: () => ({
      ticked: radios.find((radio) => radio.checked)?.value ?? "none",
      disabled: radios.map((radio) => radio.disabled),
      card: card.getAttribute("aria-checked"),
      cardDisabled: card.disabled,
    }),
  };
}

function groupShownIn({ own, app, rule, ticked }: Vars) {
  const isDisabled = rule === "disabled";
  return {
    ticked,
    disabled: [isDisabled, isDisabled],
    card: String((app === "unset" ? own : app) === "c"),
    cardDisabled: false,
  };
}

function cardsIn(vars: Vars): App {
  const model = "formal/radio-group/RadioCards.tla.ts";
  const [value, setValue] = createSignal(heldIn(stringIn(vars.value, model)));
  const [off, setOff] = createSignal(recordIn(vars.off, model));
  let takes = false;
  const { host, leave } = placed(() => (
    <Radio.Group
      value={value()}
      onChange={(next) => {
        if (takes) setValue(next);
      }}
    >
      {cardNames.map((name) => (
        <Radio.Card value={name} disabled={off()[name] === true}>
          {name}
        </Radio.Card>
      ))}
    </Radio.Group>
  ));
  const cards = [...host.querySelectorAll("button")];
  const move = (towards: string, taken: boolean) => {
    takes = taken;
    const key = towards === "next" ? "ArrowDown" : "ArrowUp";
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
  };
  return {
    leave,
    steps: {
      write: (next) => setValue(heldIn(next)),
      switchCard: (name) => setOff((before) => ({ ...before, [name]: before[name] !== true })),
      tab: () => cards.find((card) => card.tabIndex === 0 && !card.disabled)?.focus(),
      leave: () => (document.activeElement as HTMLElement).blur(),
      take: (towards) => move(towards, true),
      refuse: (towards) => move(towards, false),
    },
    shown: () => ({
      chosen: cards
        .filter((card) => card.getAttribute("aria-checked") === "true")
        .map((card) => card.textContent),
      stops: cards
        .filter((card) => card.tabIndex === 0 && !card.disabled)
        .map((card) => card.textContent),
      focus: cards.find((card) => card === document.activeElement)?.textContent ?? "none",
    }),
  };
}

function cardsShownIn({ value, off, focus }: Vars) {
  const enabled = cardNames.filter((name) => (off as Vars)[name] !== true);
  const stop = enabled.find((name) => name === value) ?? enabled[0];
  return {
    chosen: value === "none" ? [] : [value],
    stops: stop === undefined ? [] : [stop],
    focus,
  };
}

const replays: readonly (readonly [
  string,
  FormalModel,
  (vars: Vars) => App,
  (vars: Vars) => unknown,
])[] = [
  [
    "a Radio.Group of two radios and a card takes every step of its model from every state: the chosen radio, what is disabled and the card",
    "formal/radio-group/RadioGroup.tla.ts",
    groupIn,
    groupShownIn,
  ],
  [
    "a Radio.Group of cards takes every step of its model from every state: the chosen card, the tab stop and the focus",
    "formal/radio-group/RadioCards.tla.ts",
    cardsIn,
    cardsShownIn,
  ],
];

test.for(replays)("%s", { timeout: 120_000 }, async ([, model, appIn, shownIn]) => {
  const graph = await modelGraph(model);
  const starts = graph.initial.map((start) => ({
    start,
    reached: new Set(reachedFrom(graph, start.id)),
  }));
  const pathTo = (id: string) =>
    starts
      .filter(({ reached }) => reached.has(id))
      .map(({ start }) => ({ start, path: pathBetween(graph, start.id, id) }))
      .reduce((best, each) => (each.path.length < best.path.length ? each : best));
  const take = async (start: string, edges: readonly GraphEdge[]) => {
    const app = appIn(varsOf(graph, start));
    for (const { action, parameters } of edges) {
      const [name] = parameters.map(String);
      const done = app.steps[action](name);
      flush();
      if (action === "look" || model === "formal/radio-group/RadioCards.tla.ts") await done;
      flush();
    }
    const shown = app.shown();
    app.leave();
    return shown;
  };
  let taken = 0;
  for (const from of graph.states.keys()) {
    const { start, path } = pathTo(from);
    for (const edge of graph.out.get(from) ?? []) {
      const steps = [...path, edge];
      const trail = `${start.id}: ${steps.map(({ label }) => label).join(", ")}`;
      expect(await take(start.id, steps), trail).toEqual(shownIn(varsOf(graph, edge.to)));
      taken += 1;
    }
  }
  expect(taken).toBe([...graph.out.values()].flat().length);
});
