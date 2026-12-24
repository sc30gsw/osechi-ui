import { render } from "@solidjs/web";
import { createSignal, flush, For, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import { server } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { modelGraph, pathBetween, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { stringIn, type TlaValue, type Vars } from "../../../scripts/formal/tla-value.ts";

const { NativeSelect } = (await import("#/dist/index.js")) as typeof Library;

const model = formalModels.nativeSelect;

const settled = () => new Promise((resolve) => setTimeout(resolve));

type Listed = { readonly text: string; readonly disabled: boolean };

const listOf = (names: readonly TlaValue[]): Listed[] =>
  names
    .filter((name) => name !== "none")
    .map((name) => ({ text: name === "b" ? "b" : "a", disabled: name === "aOff" }));

const heldIn = (name: TlaValue) => (name === "none" ? undefined : stringIn(name, model));

function appOption(first: Listed) {
  const [now, become] = createSignal(first);
  return { now, become };
}

function mountedIn(vars: Vars) {
  const [value, setValue] = createSignal(heldIn(vars.value));
  const [options, setOptions] = createSignal((vars.options as Listed[]).map(appOption));
  const [onPage, setOnPage] = createSignal(true);
  let takes = false;
  let reads = 0;
  const read = () => {
    reads += 1;
    return value();
  };
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = render(
    () => (
      <Show when={onPage()}>
        <NativeSelect
          value={read()}
          onChange={(event) => {
            if (takes) setValue(event.currentTarget.value);
          }}
        >
          <optgroup label="Options">
            <For each={options()}>
              {({ now }) => (
                <option value={now().text} disabled={now().disabled}>
                  {now().text}
                </option>
              )}
            </For>
          </optgroup>
        </NativeSelect>
      </Show>
    ),
    form,
  );
  flush();
  const select = form.querySelector("select") as HTMLSelectElement;
  const choose = (text: TlaValue, taken: boolean) => {
    takes = taken;
    select.value = stringIn(text, model);
    select.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const steps: Record<string, (parameters: readonly TlaValue[]) => unknown> = {
    write: ([held]) => setValue(heldIn(held)),
    take: ([text]) => choose(text, true),
    refuse: ([text]) => choose(text, false),
    remake: (names) => setOptions(listOf(names).map(appOption)),
    edit: (names) => {
      for (const [at, option] of listOf(names).entries()) options()[at].become(option);
    },
    resetTheForm: () => form.reset(),
    look: settled,
    leave: () => setOnPage(false),
  };
  const seen = () => ({
    page: select.isConnected ? "live" : "left",
    shows: select.selectedIndex + 1,
  });
  return {
    take: async (edges: readonly GraphEdge[]) => {
      const shown = [];
      for (const { action, parameters } of edges) {
        const done = steps[action](parameters);
        flush();
        if (action === "look") await done;
        shown.push(seen());
      }
      dispose();
      const readBefore = reads;
      await settled();
      form.remove();
      return { shown, afterItLeft: { shows: seen().shows, reads: reads - readBefore } };
    },
  };
}

test(
  "a NativeSelect takes every step of its model from every state: the option that shows, on the page and after it left, where it reads the app's value no more",
  { tags: ["rule:restated-model-native-select-tied"], timeout: 60_000 },
  async () => {
    const graph = await modelGraph(model);
    const pathTo = (id: string) =>
      graph.initial
        .map((start) => ({ start, path: pathBetween(graph, start.id, id) }))
        .reduce((best, each) => (each.path.length < best.path.length ? each : best));
    const errors: string[] = [];
    const hear = (event: ErrorEvent) => void errors.push(event.message);
    window.addEventListener("error", hear);
    let taken = 0;
    for (const from of graph.states.keys()) {
      const { start, path } = pathTo(from);
      for (const edge of graph.out.get(from) ?? []) {
        const app = mountedIn(varsOf(graph, start.id));
        await settled();
        const steps = [...path, edge];
        const trail = `in ${server.browser}, from ${JSON.stringify(start.vars)}: ${steps.map(({ label }) => label).join(", ")}`;
        const states = steps.map(({ to }) => varsOf(graph, to));
        expect(await app.take(steps), trail).toEqual({
          shown: states.map(({ page, shows }) => ({ page, shows })),
          afterItLeft: { shows: states.at(-1)?.shows, reads: 0 },
        });
        taken += 1;
      }
    }
    window.removeEventListener("error", hear);
    expect(errors, "uncaught").toEqual([]);
    expect(taken).toBe([...graph.out.values()].flat().length);
  },
);
