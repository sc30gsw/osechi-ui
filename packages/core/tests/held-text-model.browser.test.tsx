import { render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import { server } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import {
  modelGraph,
  pathBetween,
  reachedFrom,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { stringIn, type TlaValue, type Vars } from "../../../scripts/formal/tla-value.ts";

const { TextInput } = (await import("#/dist/index.js")) as typeof Library;

const model = formalModels.heldText;

const settled = () => new Promise((resolve) => setTimeout(resolve));

const heldIn = (name: TlaValue) => (name === "none" ? undefined : stringIn(name, model));

type Heard = Event & { readonly currentTarget: HTMLInputElement };

function mountedIn(vars: Vars) {
  const [value, setValue] = createSignal(heldIn(vars.held));
  const [onPage, setOnPage] = createSignal(true);
  let takes = false;
  const hear = (event: Heard) => {
    if (takes) setValue(event.currentTarget.value);
  };
  const hears = vars.hears === "input" ? { onInput: hear } : { onChange: hear };
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Show when={onPage()}>
        <TextInput label="City" defaultValue="a" value={value()} {...hears} />
      </Show>
    ),
    host,
  );
  flush();
  const field = host.querySelector("input") as HTMLInputElement;
  field.value = stringIn(vars.shows, model);
  const send = (event: Event, taken = false) => {
    takes = taken;
    field.dispatchEvent(event);
  };
  const type = (text: TlaValue, taken: boolean) => {
    field.value = stringIn(text, model);
    send(new InputEvent("input", { bubbles: true }), taken);
  };
  const steps: Record<string, (parameters: readonly TlaValue[]) => unknown> = {
    take: ([text]) => type(text, true),
    refuse: ([text]) => type(text, false),
    commitTaken: () => send(new Event("change", { bubbles: true }), true),
    commitRefused: () => send(new Event("change", { bubbles: true })),
    startComposing: () => send(new CompositionEvent("compositionstart", { bubbles: true })),
    endComposing: () => send(new CompositionEvent("compositionend", { bubbles: true })),
    look: () => Promise.resolve(),
    lookLater: settled,
    write: ([text]) => setValue(stringIn(text, model)),
    leave: () => setOnPage(false),
  };
  return async (edges: readonly GraphEdge[]) => {
    const shown = [];
    for (const { action, parameters } of edges) {
      const done = steps[action](parameters);
      flush();
      if (action.startsWith("look")) await done;
      shown.push({ page: field.isConnected ? "live" : "left", shows: field.value });
    }
    await settled();
    const atLast = field.value;
    dispose();
    host.remove();
    return { shown, atLast };
  };
}

test(
  "a TextInput takes every step of its model from every state, reached from every start: the text that shows, also while it is composed and once the field has left",
  { tags: ["rule:restated-model-held-text-tied"], timeout: 60_000 },
  async () => {
    const graph = await modelGraph(model);
    const pathsTo = (id: string) =>
      graph.initial
        .filter((start) => reachedFrom(graph, start.id).includes(id))
        .map((start) => ({ start, path: pathBetween(graph, start.id, id) }));
    const settledIn = ({ held, shows, composing, owedNow, owedLater }: Vars) =>
      (owedNow === true || owedLater === true) && composing === false && held !== "none"
        ? held
        : shows;
    const taken = new Set<GraphEdge>();
    for (const from of graph.states.keys()) {
      for (const { start, path } of pathsTo(from)) {
        for (const edge of graph.out.get(from) ?? []) {
          const steps = [...path, edge];
          const trail = `in ${server.browser}, from ${JSON.stringify(start.vars)}: ${steps.map(({ label }) => label).join(", ")}`;
          const states = steps.map(({ to }) => varsOf(graph, to));
          expect(await mountedIn(varsOf(graph, start.id))(steps), trail).toEqual({
            shown: states.map(({ page, shows }) => ({ page, shows })),
            atLast: settledIn(varsOf(graph, edge.to)),
          });
          taken.add(edge);
        }
      }
    }
    expect(taken.size).toBe([...graph.out.values()].flat().length);
  },
);
