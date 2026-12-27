import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, pathBetween, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";

const { Checkbox, Switch } = (await import("#/dist/index.js")) as typeof Library;

const model = formalModels.groupValues;

const settled = () => new Promise((resolve) => setTimeout(resolve));

const isNone = (list: readonly string[]) => list[0] === "none";

const listOf = (names: readonly string[]) => (names[0] === "empty" ? [] : names);

const heldIn = (list: readonly string[]) => (isNone(list) ? undefined : list);

type GroupProps = Library.CheckboxGroupProps<string>;

const boxAndCard = {
  group: (props: GroupProps) => (
    <Checkbox.Group {...props}>
      <Checkbox value="a" aria-label="a" />
      <Checkbox.Card value="c">c</Checkbox.Card>
    </Checkbox.Group>
  ),
  second: "button",
  secondIsLocked: () => false,
};

const twoSwitches = {
  group: (props: GroupProps) => (
    <Switch.Group {...props}>
      <Switch value="a" aria-label="a" />
      <Switch value="c" aria-label="c" />
    </Switch.Group>
  ),
  second: 'input[value="c"]',
  secondIsLocked: (vars: Vars) => isLockedIn(vars, "c"),
};

type Setup = typeof boxAndCard | typeof twoSwitches;

const valueIn = ({ app, own }: Vars) => heldIn(app as string[]) ?? (own as string[]);

function isLockedIn(vars: Vars, item: string) {
  const value = valueIn(vars);
  const isFull = vars.rule === "limit" && value.length > 0 && !value.includes(item);
  return vars.rule === "disabled" || isFull;
}

type Graph = Awaited<ReturnType<typeof modelGraph>>;

const pressesOfTheSecond = ["press_c", "take_c", "refuse_c"];

function stepsOnThePage(setup: Setup, graph: Graph): Graph {
  const canHappen = ({ from, label }: GraphEdge) => {
    const vars = varsOf(graph, from);
    const isDead = vars.rule === "disabled" && setup.secondIsLocked(vars);
    return !(isDead && pressesOfTheSecond.includes(label));
  };
  return {
    ...graph,
    out: new Map([...graph.out].map(([from, edges]) => [from, edges.filter(canHappen)])),
  };
}

function mountedIn(setup: Setup, vars: Vars) {
  const [value, setValue] = createSignal(heldIn(vars.app as string[]));
  const [rule, setRule] = createSignal(stringIn(vars.rule, model));
  let takes = false;
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <setup.group
        value={value()}
        defaultValue={vars.own as string[]}
        onChange={(next) => {
          if (takes) setValue(next);
        }}
        disabled={rule() === "disabled"}
        readOnly={rule() === "readOnly"}
        maxSelectedValues={rule() === "limit" ? 1 : undefined}
        name="values"
      />
    ),
    host,
  );
  flush();
  const box = host.querySelector('input[type="checkbox"]') as HTMLInputElement;
  const second = host.querySelector(setup.second) as HTMLButtonElement | HTMLInputElement;
  const hidden = host.querySelector('input[type="hidden"]') as HTMLInputElement;
  const press = (item: string, taken: boolean) => {
    takes = taken;
    (item === "a" ? box : second).click();
  };
  const steps: Record<string, (names: string[]) => unknown> = {
    write: (names) => setValue(heldIn(listOf(names))),
    follow: ([next]) => setRule(next),
    press: ([item]) => press(item, false),
    take: ([item]) => press(item, true),
    refuse: ([item]) => press(item, false),
    look: settled,
  };
  return {
    take: async (edges: readonly GraphEdge[]) => {
      for (const { action, parameters } of edges) {
        const done = steps[action](parameters.map(String));
        flush();
        if (action === "look") await done;
      }
      const shown = {
        box: box.checked,
        boxDisabled: box.disabled,
        secondDisabled: second.disabled,
        hidden: hidden.value,
      };
      await settled();
      flush();
      const secondChosen = second.matches(':checked, [aria-checked="true"]');
      dispose();
      host.remove();
      return { ...shown, secondChosen };
    },
  };
}

function shownIn(setup: Setup, vars: Vars) {
  const value = valueIn(vars);
  return {
    box: vars.ticked,
    boxDisabled: isLockedIn(vars, "a"),
    secondDisabled: setup.secondIsLocked(vars),
    secondChosen: value.includes("c"),
    hidden: value.join(","),
  };
}

test.for([
  ["a Checkbox.Group with a box and a card", boxAndCard],
  ["a Switch.Group with two switches", twoSwitches],
] as const)(
  "%s takes every step of its model from every state: what each control shows, whether it is disabled, and the hidden input",
  { tags: ["rule:restated-model-group-values-tied"], timeout: 120_000 },
  async ([, setup]) => {
    const graph = stepsOnThePage(setup, await modelGraph(model));
    const pathTo = (id: string) =>
      graph.initial
        .map((start) => ({ start, path: pathBetween(graph, start.id, id) }))
        .reduce((best, each) => (each.path.length < best.path.length ? each : best));
    let taken = 0;
    for (const from of graph.states.keys()) {
      const { start, path } = pathTo(from);
      for (const edge of graph.out.get(from) ?? []) {
        const steps = [...path, edge];
        const trail = `${start.id}: ${steps.map(({ label }) => label).join(", ")}`;
        const app = mountedIn(setup, varsOf(graph, start.id));
        expect(await app.take(steps), trail).toEqual(shownIn(setup, varsOf(graph, edge.to)));
        taken += 1;
      }
    }
    expect(taken).toBe([...graph.out.values()].flat().length);
  },
);
