import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, pathBetween, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";

const { Checkbox } = (await import("#/dist/index.js")) as typeof Library;

const model = formalModels.groupValues;

const settled = () => new Promise((resolve) => setTimeout(resolve));

const isNone = (list: readonly string[]) => list[0] === "none";

const listOf = (names: readonly string[]) => (names[0] === "empty" ? [] : names);

const heldIn = (list: readonly string[]) => (isNone(list) ? undefined : list);

type GroupProps = Pick<
  Library.CheckboxGroupProps<string>,
  "value" | "defaultValue" | "onChange" | "disabled" | "readOnly" | "maxSelectedValues" | "name"
>;

function BoxAndCard(props: GroupProps) {
  return (
    <Checkbox.Group {...props}>
      <Checkbox value="a" aria-label="a" />
      <Checkbox.Card value="c">c</Checkbox.Card>
    </Checkbox.Group>
  );
}

function mountedIn(vars: Vars, View: (props: GroupProps) => JSX.Element) {
  const [value, setValue] = createSignal(heldIn(vars.app as string[]));
  const [rule, setRule] = createSignal(stringIn(vars.rule, model));
  let takes = false;
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <View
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
  const card = host.querySelector("button") as HTMLButtonElement;
  const hidden = host.querySelector('input[type="hidden"]') as HTMLInputElement;
  const press = (item: string, taken: boolean) => {
    takes = taken;
    (item === "a" ? box : card).click();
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
        card: card.getAttribute("aria-checked"),
        cardDisabled: card.disabled,
        hidden: hidden.value,
      };
      dispose();
      host.remove();
      return shown;
    },
  };
}

function shownIn({ own, app, rule, ticked }: Vars) {
  const value = heldIn(app as string[]) ?? (own as string[]);
  const isFull = rule === "limit" && value.length > 0 && !value.includes("a");
  return {
    box: ticked,
    boxDisabled: rule === "disabled" || isFull,
    card: String(value.includes("c")),
    cardDisabled: false,
    hidden: value.join(","),
  };
}

test(
  "a Checkbox.Group takes every step of its model from every state: the box, whether it is disabled, the card and the hidden input",
  { tags: ["rule:restated-model-group-values-tied"], timeout: 120_000 },
  async () => {
    const graph = await modelGraph(model);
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
        const app = mountedIn(varsOf(graph, start.id), BoxAndCard);
        expect(await app.take(steps), trail).toEqual(shownIn(varsOf(graph, edge.to)));
        taken += 1;
      }
    }
    expect(taken).toBe([...graph.out.values()].flat().length);
  },
);
